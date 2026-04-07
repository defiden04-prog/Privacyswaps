import { Connection, Keypair, PublicKey } from '@solana/web3.js';
import { getAssociatedTokenAddressSync } from '@solana/spl-token';
import { readFileSync } from 'node:fs';

const sender = Keypair.fromSecretKey(
  Uint8Array.from(JSON.parse(readFileSync('tmp/devnet-test-wallet.json', 'utf8')))
);
const mint = new PublicKey('So11111111111111111111111111111111111111112');
const ata = getAssociatedTokenAddressSync(mint, sender.publicKey);
const connection = new Connection('https://api.devnet.solana.com', 'confirmed');

console.log('sender', sender.publicKey.toBase58());
console.log('ata', ata.toBase58());

const info = await connection.getAccountInfo(ata, 'confirmed');
console.log('exists', Boolean(info));

if (info) {
  const balance = await connection.getTokenAccountBalance(ata, 'confirmed');
  console.log(JSON.stringify(balance.value, null, 2));
}
