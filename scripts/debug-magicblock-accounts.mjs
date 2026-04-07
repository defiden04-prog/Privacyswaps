import { Keypair, PublicKey, VersionedTransaction, Transaction } from '@solana/web3.js';
import { getAssociatedTokenAddressSync } from '@solana/spl-token';
import { readFileSync } from 'node:fs';

const sender = Keypair.fromSecretKey(
  Uint8Array.from(JSON.parse(readFileSync('tmp/devnet-test-wallet.json', 'utf8')))
);
const mint = new PublicKey('So11111111111111111111111111111111111111112');
const standardAta = getAssociatedTokenAddressSync(mint, sender.publicKey);

const response = await fetch('http://127.0.0.1:3001/api/privacy-swap/deposit', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    owner: sender.publicKey.toBase58(),
    amount: '20000000',
    mint: mint.toBase58(),
    phase: 'deposit',
  }),
});

const payload = await response.json();
const serialized = payload.data.transactions[0].transaction;
const bytes = Buffer.from(serialized, 'base64');

let keys;
try {
  const tx = VersionedTransaction.deserialize(bytes);
  keys = tx.message.staticAccountKeys.map((key) => key.toBase58());
} catch {
  const tx = Transaction.from(bytes);
  keys = tx.compileMessage().accountKeys.map((key) => key.toBase58());
}

console.log(JSON.stringify({
  sender: sender.publicKey.toBase58(),
  standardAta: standardAta.toBase58(),
  txKeys: keys,
}, null, 2));
