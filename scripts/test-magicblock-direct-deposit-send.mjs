import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
  VersionedTransaction,
} from '@solana/web3.js';
import { readFileSync } from 'node:fs';

const DEVNET_RPC_URL = 'https://api.devnet.solana.com';
const MAGIC_ROUTE_URL = 'https://devnet-router.magicblock.app';
const MAGIC_API_URL = 'https://api.docs.magicblock.app';
const SOL_MINT = 'So11111111111111111111111111111111111111112';
const ASSOCIATED_TOKEN_PROGRAM_ID = new PublicKey('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL');
const TOKEN_PROGRAM_ID = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');

function findProgramAddressSync(seeds, programId) {
  let nonce = 255;
  while (nonce >= 0) {
    try {
      const seedsWithNonce = [...seeds, Buffer.from([nonce])];
      const address = PublicKey.createProgramAddressSync(seedsWithNonce, programId);
      return [address, nonce];
    } catch {
      nonce -= 1;
    }
  }

  throw new Error('Unable to derive PDA');
}

function getAssociatedTokenAddress(mint, owner) {
  return findProgramAddressSync(
    [owner.toBuffer(), TOKEN_PROGRAM_ID.toBuffer(), mint.toBuffer()],
    ASSOCIATED_TOKEN_PROGRAM_ID
  )[0];
}

function createAssociatedTokenAccountIdempotentInstruction(payer, ata, owner, mint) {
  return new TransactionInstruction({
    keys: [
      { pubkey: payer, isSigner: true, isWritable: true },
      { pubkey: ata, isSigner: false, isWritable: true },
      { pubkey: owner, isSigner: false, isWritable: false },
      { pubkey: mint, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
    ],
    programId: ASSOCIATED_TOKEN_PROGRAM_ID,
    data: Buffer.from([1]),
  });
}

function createSyncNativeInstruction(account) {
  return new TransactionInstruction({
    keys: [{ pubkey: account, isSigner: false, isWritable: true }],
    programId: TOKEN_PROGRAM_ID,
    data: Buffer.from([17]),
  });
}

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

  const devnet = new Connection(DEVNET_RPC_URL, 'confirmed');
  const magic = new Connection(MAGIC_ROUTE_URL, 'confirmed');
  const skipSenderDeposit = process.env.SKIP_SENDER_DEPOSIT === '1';
  const skipRecipientInit = process.env.SKIP_RECIPIENT_INIT === '1';
  const doWithdraw = process.env.DO_WITHDRAW === '1';
  const onlyWithdraw = process.env.ONLY_WITHDRAW === '1';
  const prepareOnDevnet = process.env.PREPARE_ON_DEVNET === '1';

  console.log('Sender:', sender.publicKey.toBase58());
  console.log('Recipient:', recipient.publicKey.toBase58());
  console.log('Sender balance:', (await devnet.getBalance(sender.publicKey)) / LAMPORTS_PER_SOL, 'SOL');

  const wrapAmount = 1 * LAMPORTS_PER_SOL;
  const privateAmount = 1;
  const mint = new PublicKey(SOL_MINT);
  const wsolAta = getAssociatedTokenAddress(mint, sender.publicKey);

  const wrapTx = new Transaction().add(
    createAssociatedTokenAccountIdempotentInstruction(sender.publicKey, wsolAta, sender.publicKey, mint),
    SystemProgram.transfer({
      fromPubkey: sender.publicKey,
      toPubkey: wsolAta,
      lamports: wrapAmount,
    }),
    createSyncNativeInstruction(wsolAta)
  );
  const { blockhash } = await devnet.getLatestBlockhash('confirmed');
  wrapTx.recentBlockhash = blockhash;
  wrapTx.feePayer = sender.publicKey;

  if (!skipSenderDeposit) {
    console.log('Submitting wrap');
    console.log('Wrap signature:', await signAndSend(devnet, wrapTx, sender));

    await new Promise((resolve) => setTimeout(resolve, 1200));

    console.log('Requesting deposit transaction');
    const depositPayload = await callMagicBlock('/private/tx/deposit', {
      payer: sender.publicKey.toBase58(),
      user: sender.publicKey.toBase58(),
      mint: SOL_MINT,
      amount: privateAmount,
      endpoint_url: DEVNET_RPC_URL,
    });
    console.log('Deposit signature:', await signAndSend(devnet, deserializeTransaction(depositPayload.transaction), sender));
  }

  if (!onlyWithdraw) {
    console.log('Requesting private send transaction');
  }

  if (!onlyWithdraw && !skipRecipientInit) {
    console.log('Requesting recipient private account init transaction');
    const recipientInitPayload = await callMagicBlock('/private/tx/deposit', {
      payer: recipient.publicKey.toBase58(),
      user: recipient.publicKey.toBase58(),
      mint: SOL_MINT,
      amount: 0,
      endpoint_url: DEVNET_RPC_URL,
    });
    console.log('Recipient init signature:', await signAndSend(devnet, deserializeTransaction(recipientInitPayload.transaction), recipient));

    await new Promise((resolve) => setTimeout(resolve, 1200));
  }

  if (!onlyWithdraw) {
    const sendPayload = await callMagicBlock('/private/tx/transfer-amount', {
      sender: sender.publicKey.toBase58(),
      recipient: recipient.publicKey.toBase58(),
      mint: SOL_MINT,
      amount: privateAmount,
      endpoint_url: DEVNET_RPC_URL,
    });
    console.log('Send signature:', await signAndSend(magic, deserializeTransaction(sendPayload.transaction), sender));
  }

  if (doWithdraw) {
    console.log('Requesting prepare-withdrawal transaction');
    const preparePayload = await callMagicBlock('/private/tx/prepare-withdrawal', {
      user: recipient.publicKey.toBase58(),
      mint: SOL_MINT,
      endpoint_url: DEVNET_RPC_URL,
    });
    const prepareConnection = prepareOnDevnet ? devnet : magic;
    console.log('Prepare-withdrawal signature:', await signAndSend(prepareConnection, deserializeTransaction(preparePayload.transaction), recipient));

    await new Promise((resolve) => setTimeout(resolve, 1200));

    console.log('Requesting withdraw transaction');
    const withdrawPayload = await callMagicBlock('/private/tx/withdraw', {
      owner: recipient.publicKey.toBase58(),
      user: recipient.publicKey.toBase58(),
      mint: SOL_MINT,
      amount: privateAmount,
      endpoint_url: DEVNET_RPC_URL,
    });
    console.log('Withdraw signature:', await signAndSend(devnet, deserializeTransaction(withdrawPayload.transaction), recipient));
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
