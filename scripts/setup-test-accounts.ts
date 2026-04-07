import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
} from '@solana/web3.js';
import { writeFileSync } from 'node:fs';

// Hardcode the mint addresses to avoid import issues
const DEVNET_USDC_MINT = '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU';
const DEVNET_USDT_MINT = 'Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr';

const DEVNET_RPC_URL = 'https://api.devnet.solana.com';
const connection = new Connection(DEVNET_RPC_URL, 'confirmed');

// Create test keypairs
const sender = Keypair.generate();
const recipient = Keypair.generate();

console.log('Generated test accounts:');
console.log('Sender:', sender.publicKey.toBase58());
console.log('Recipient:', recipient.publicKey.toBase58());

// Save keypairs for testing
writeFileSync('tmp/test-sender-keypair.json', JSON.stringify(Array.from(sender.secretKey)));
writeFileSync('tmp/test-recipient-keypair.json', JSON.stringify(Array.from(recipient.secretKey)));

async function fundWithSOL(keypair: Keypair, amount: number) {
  console.log('\nFunding account with ' + amount + ' SOL...');

  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const airdropSig = await connection.requestAirdrop(keypair.publicKey, amount * LAMPORTS_PER_SOL);
      await connection.confirmTransaction(airdropSig, 'confirmed');

      const balance = await connection.getBalance(keypair.publicKey, 'confirmed');
      console.log('Balance: ' + (balance / LAMPORTS_PER_SOL) + ' SOL');
      return;
    } catch (error) {
      console.log('Airdrop attempt ' + attempt + ' failed');
      if (attempt < 5) {
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
  }
  throw new Error('Failed to fund account with SOL');
}

async function main() {
  try {
    // Fund both accounts with SOL
    await fundWithSOL(sender, 2);
    await fundWithSOL(recipient, 1);

    console.log('\nTest accounts setup complete!');
    console.log('\nTo use these accounts, set environment variables:');
    console.log('export SENDER_KEYPAIR_PATH=tmp/test-sender-keypair.json');
    console.log('export RECIPIENT_KEYPAIR_PATH=tmp/test-recipient-keypair.json');
    console.log('\nNote: For token transfers, you may need to get USDC/USDT from a devnet faucet');

  } catch (error) {
    console.error('Setup failed');
    process.exit(1);
  }
}

main();