import {
  Connection,
  Keypair,
  Transaction,
  VersionedTransaction,
  LAMPORTS_PER_SOL,
} from '@solana/web3.js';
import { readFileSync } from 'node:fs';

const SEND_API_URL = 'http://127.0.0.1:3000/api/privacy-swap/send';
const DEVNET_RPC_URLS = [
  'https://api.devnet.solana.com',
  'https://rpc.ankr.com/solana_devnet',
];
const MAGIC_ROUTER_URL = 'https://devnet-router.magicblock.app';
const SOL_MINT = 'So11111111111111111111111111111111111111112';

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
    const sig = await connection.sendTransaction(tx, {
      maxRetries: 3,
      skipPreflight: false,
    });
    await connection.confirmTransaction(sig, 'confirmed');
    return sig;
  }

  tx.sign(signer);
  const sig = await connection.sendRawTransaction(tx.serialize(), {
    maxRetries: 3,
    skipPreflight: false,
  });
  await connection.confirmTransaction(sig, 'confirmed');
  return sig;
}

async function sleep(ms) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function fundSender(sender) {
  let lastError;

  for (const rpcUrl of DEVNET_RPC_URLS) {
    const connection = new Connection(rpcUrl, 'confirmed');

    for (let attempt = 1; attempt <= 5; attempt += 1) {
      try {
        const airdropSig = await connection.requestAirdrop(sender.publicKey, LAMPORTS_PER_SOL);
        await connection.confirmTransaction(airdropSig, 'confirmed');
        const balance = await connection.getBalance(sender.publicKey, 'confirmed');

        if (balance > 0) {
          return { connection, rpcUrl, airdropSig, balance };
        }
      } catch (error) {
        lastError = error;
      }

      await sleep(1500 * attempt);
    }
  }

  throw lastError ?? new Error('Unable to fund sender wallet on devnet');
}

async function main() {
  const magic = new Connection(MAGIC_ROUTER_URL, 'confirmed');

  const senderSecret = process.env.SENDER_KEYPAIR_PATH
    ? Uint8Array.from(JSON.parse(readFileSync(process.env.SENDER_KEYPAIR_PATH, 'utf8')))
    : null;
  const recipientSecret = process.env.RECIPIENT_KEYPAIR_PATH
    ? Uint8Array.from(JSON.parse(readFileSync(process.env.RECIPIENT_KEYPAIR_PATH, 'utf8')))
    : null;

  const sender = senderSecret ? Keypair.fromSecretKey(senderSecret) : Keypair.generate();
  const recipient = recipientSecret ? Keypair.fromSecretKey(recipientSecret) : Keypair.generate();

  console.log('Sender:', sender.publicKey.toBase58());
  console.log('Recipient:', recipient.publicKey.toBase58());

  if (senderSecret) {
    const devnet = new Connection(DEVNET_RPC_URLS[0], 'confirmed');
    const balance = await devnet.getBalance(sender.publicKey, 'confirmed');
    console.log('Sender balance before transfer:', balance / LAMPORTS_PER_SOL, 'SOL');
  } else {
    const { rpcUrl, airdropSig, balance } = await fundSender(sender);
    console.log('Funding RPC:', rpcUrl);
    console.log('Airdrop signature:', airdropSig);
    console.log('Sender balance after airdrop:', balance / LAMPORTS_PER_SOL, 'SOL');
  }

  const amountLamports = 0.01 * LAMPORTS_PER_SOL;
  const response = await fetch(SEND_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      tokenMint: SOL_MINT,
      amount: String(Math.floor(amountLamports)),
      sender: sender.publicKey.toBase58(),
      recipient: recipient.publicKey.toBase58(),
    }),
  });

  const payload = await response.json();
  console.log('API status:', response.status);
  console.log('API payload:', JSON.stringify(payload, null, 2));

  if (!response.ok) {
    throw new Error(payload.error || 'Send API failed');
  }

  const txs = payload?.data?.transactions ?? [];
  if (!Array.isArray(txs) || txs.length === 0) {
    throw new Error('No transactions returned by send API');
  }

  for (const step of txs) {
    console.log(`Submitting: ${step.label}`);
    const tx = deserializeTransaction(step.transaction);
    const sig = await signAndSend(magic, tx, sender);
    console.log(`Confirmed ${step.label}: ${sig}`);
  }

  console.log('Private send flow completed.');
}

main().catch((error) => {
  console.error('Test failed:', error);
  process.exitCode = 1;
});
