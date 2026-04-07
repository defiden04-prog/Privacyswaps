import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  Transaction,
  VersionedTransaction,
} from '@solana/web3.js';
import { ConnectionMagicRouter } from '@magicblock-labs/ephemeral-rollups-sdk';
import { readFileSync } from 'node:fs';

const DEVNET_RPC_URL = 'https://api.devnet.solana.com';
const MAGIC_ROUTE_URL = 'https://devnet-router.magicblock.app';
const MAGIC_API_URL = 'https://api.docs.magicblock.app';

function deserializeTransaction(base64) {
  const bytes = Buffer.from(base64, 'base64');

  try {
    return VersionedTransaction.deserialize(bytes);
  } catch {
    return Transaction.from(bytes);
  }
}

async function signAndSend(connection, tx, signer) {
  if (tx instanceof VersionedTransaction) {
    tx.sign([signer]);
    const signature = await connection.sendRawTransaction(Buffer.from(tx.serialize()), {
      maxRetries: 3,
      skipPreflight: false,
    });
    await connection.confirmTransaction(signature, 'confirmed');
    return signature;
  }

  tx.sign(signer);
  const signature = await connection.sendRawTransaction(tx.serialize(), {
    maxRetries: 3,
    skipPreflight: false,
  });
  await connection.confirmTransaction(signature, 'confirmed');
  return signature;
}

async function signAndSendViaRouter(connection, tx, signer) {
  if (tx instanceof VersionedTransaction) {
    tx.sign([signer]);
    const signature = await connection.sendRawTransaction(Buffer.from(tx.serialize()), {
      maxRetries: 3,
      skipPreflight: false,
    });
    await connection.confirmTransaction(signature, 'confirmed');
    return signature;
  }

  return connection.sendAndConfirmTransaction(tx, [signer], {
    commitment: 'confirmed',
    skipPreflight: false,
  });
}

async function callMagicBlock(path, body) {
  const response = await fetch(`${MAGIC_API_URL}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error || payload.detail || `${path} failed`);
  }

  return payload;
}

async function main() {
  const sender = Keypair.fromSecretKey(
    Uint8Array.from(JSON.parse(readFileSync(process.env.SENDER_KEYPAIR_PATH, 'utf8')))
  );
  const recipient = Keypair.fromSecretKey(
    Uint8Array.from(JSON.parse(readFileSync(process.env.RECIPIENT_KEYPAIR_PATH, 'utf8')))
  );

  const mint = process.env.TOKEN_MINT;
  const amount = Number(process.env.PRIVATE_AMOUNT || '5');
  const endpointUrl = process.env.ENDPOINT_URL || DEVNET_RPC_URL;
  const skipDeposit = process.env.SKIP_DEPOSIT === '1';
  const skipRecipientInit = process.env.SKIP_RECIPIENT_INIT === '1';
  const skipSend = process.env.SKIP_SEND === '1';

  if (!mint) {
    throw new Error('TOKEN_MINT is required');
  }

  const devnet = new Connection(DEVNET_RPC_URL, 'confirmed');
  const magic = new ConnectionMagicRouter(MAGIC_ROUTE_URL, 'confirmed');

  console.log('Sender:', sender.publicKey.toBase58());
  console.log('Recipient:', recipient.publicKey.toBase58());
  console.log('Mint:', mint);
  console.log('Amount:', amount);
  console.log('Endpoint:', endpointUrl);
  console.log('Sender SOL balance:', (await devnet.getBalance(sender.publicKey)) / LAMPORTS_PER_SOL);
  console.log('Recipient SOL balance:', (await devnet.getBalance(recipient.publicKey)) / LAMPORTS_PER_SOL);

  if (!skipDeposit) {
    console.log('Requesting sender deposit transaction');
    const depositPayload = await callMagicBlock('/private/tx/deposit', {
      payer: sender.publicKey.toBase58(),
      user: sender.publicKey.toBase58(),
      mint,
      amount,
      endpoint_url: endpointUrl,
    });
    console.log('Deposit signature:', await signAndSend(devnet, deserializeTransaction(depositPayload.transaction), sender));

    await new Promise((resolve) => setTimeout(resolve, 1200));
  }

  if (!skipRecipientInit) {
    console.log('Requesting recipient private account init transaction');
    const recipientInitPayload = await callMagicBlock('/private/tx/deposit', {
      payer: recipient.publicKey.toBase58(),
      user: recipient.publicKey.toBase58(),
      mint,
      amount: 0,
      endpoint_url: endpointUrl,
    });
    console.log('Recipient init signature:', await signAndSend(devnet, deserializeTransaction(recipientInitPayload.transaction), recipient));

    await new Promise((resolve) => setTimeout(resolve, 1200));
  }

  if (!skipSend) {
    console.log('Requesting private send transaction');
    const sendPayload = await callMagicBlock('/private/tx/transfer-amount', {
      sender: sender.publicKey.toBase58(),
      recipient: recipient.publicKey.toBase58(),
      mint,
      amount,
      endpoint_url: endpointUrl,
    });
    console.log('Send signature:', await signAndSendViaRouter(magic, deserializeTransaction(sendPayload.transaction), sender));

    await new Promise((resolve) => setTimeout(resolve, 1200));
  }

  console.log('Requesting prepare-withdrawal transaction');
  const preparePayload = await callMagicBlock('/private/tx/prepare-withdrawal', {
      user: recipient.publicKey.toBase58(),
      mint,
      endpoint_url: endpointUrl,
    });
  console.log('Prepare-withdrawal signature:', await signAndSendViaRouter(magic, deserializeTransaction(preparePayload.transaction), recipient));

  await new Promise((resolve) => setTimeout(resolve, 1200));

  console.log('Requesting withdraw transaction');
  const withdrawPayload = await callMagicBlock('/private/tx/withdraw', {
    owner: recipient.publicKey.toBase58(),
      user: recipient.publicKey.toBase58(),
      mint,
      amount,
      endpoint_url: endpointUrl,
    });
  console.log('Withdraw signature:', await signAndSend(devnet, deserializeTransaction(withdrawPayload.transaction), recipient));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
