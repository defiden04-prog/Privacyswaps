import {
  Connection,
  Keypair,
  Transaction,
  VersionedTransaction,
  LAMPORTS_PER_SOL,
} from '@solana/web3.js';
import { readFileSync } from 'node:fs';

const APP_URL = process.env.APP_URL || 'http://127.0.0.1:3000';
const DEVNET_RPC_URL = 'https://api.devnet.solana.com';
const MAGIC_ROUTE_URL = 'https://devnet-router.magicblock.app';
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
    const sig = await connection.sendRawTransaction(Buffer.from(tx.serialize()), {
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

async function callRoute(path, body) {
  const response = await fetch(`${APP_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error || `${path} failed`);
  }

  return payload;
}

async function submitTransactions(label, transactions, signer, connection) {
  const signatures = [];

  for (const step of transactions) {
    console.log(`${label}: submitting "${step.label}"`);
    const tx = deserializeTransaction(step.transaction);
    const sig = await signAndSend(connection, tx, signer);
    signatures.push({ label: step.label, signature: sig });
    console.log(`${label}: confirmed ${sig}`);
  }

  return signatures;
}

async function main() {
  const senderSecret = Uint8Array.from(JSON.parse(readFileSync(process.env.SENDER_KEYPAIR_PATH, 'utf8')));
  const recipientSecret = Uint8Array.from(JSON.parse(readFileSync(process.env.RECIPIENT_KEYPAIR_PATH, 'utf8')));

  const sender = Keypair.fromSecretKey(senderSecret);
  const recipient = Keypair.fromSecretKey(recipientSecret);

  const devnet = new Connection(DEVNET_RPC_URL, 'confirmed');
  const magic = new Connection(MAGIC_ROUTE_URL, 'confirmed');

  const senderBalanceBefore = await devnet.getBalance(sender.publicKey, 'confirmed');
  const recipientBalanceBefore = await devnet.getBalance(recipient.publicKey, 'confirmed');

  console.log('Sender:', sender.publicKey.toBase58(), senderBalanceBefore / LAMPORTS_PER_SOL, 'SOL');
  console.log('Recipient:', recipient.publicKey.toBase58(), recipientBalanceBefore / LAMPORTS_PER_SOL, 'SOL');

  const depositAmountLamports = String(1 * LAMPORTS_PER_SOL);
  const sendAmountLamports = String(1 * LAMPORTS_PER_SOL);

  const wrapPayload = await callRoute('/api/privacy-swap/deposit', {
    owner: sender.publicKey.toBase58(),
    amount: depositAmountLamports,
    mint: SOL_MINT,
    phase: 'wrap',
  });
  console.log('Wrap API returned', wrapPayload.data.transactions.length, 'transaction(s)');
  const wrapSignatures = await submitTransactions('wrap', wrapPayload.data.transactions, sender, devnet);

  await new Promise((resolve) => setTimeout(resolve, 1200));

  const depositPayload = await callRoute('/api/privacy-swap/deposit', {
    owner: sender.publicKey.toBase58(),
    amount: depositAmountLamports,
    mint: SOL_MINT,
    phase: 'deposit',
  });
  console.log('Deposit API returned', depositPayload.data.transactions.length, 'transaction(s)');
  const depositSignatures = await submitTransactions('deposit', depositPayload.data.transactions, sender, devnet);

  const sendPayload = await callRoute('/api/privacy-swap/send', {
    tokenMint: SOL_MINT,
    amount: sendAmountLamports,
    sender: sender.publicKey.toBase58(),
    recipient: recipient.publicKey.toBase58(),
  });
  console.log('Send API returned', sendPayload.data.transactions.length, 'transaction(s)');
  const sendSignatures = await submitTransactions('send', sendPayload.data.transactions, sender, magic);

  const senderBalanceAfter = await devnet.getBalance(sender.publicKey, 'confirmed');
  const recipientBalanceAfter = await devnet.getBalance(recipient.publicKey, 'confirmed');

  console.log('Sender public balance after:', senderBalanceAfter / LAMPORTS_PER_SOL, 'SOL');
  console.log('Recipient public balance after:', recipientBalanceAfter / LAMPORTS_PER_SOL, 'SOL');
  console.log('Wrap signatures:', JSON.stringify(wrapSignatures, null, 2));
  console.log('Deposit signatures:', JSON.stringify(depositSignatures, null, 2));
  console.log('Send signatures:', JSON.stringify(sendSignatures, null, 2));
}

main().catch((error) => {
  console.error('Test failed:', error);
  process.exitCode = 1;
});
