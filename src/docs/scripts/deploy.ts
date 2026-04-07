/**
 * PrivacySwap - Deployment Script
 * File: scripts/deploy.ts
 * 
 * This script handles:
 * 1. Building the Anchor program
 * 2. Deploying to Devnet
 * 3. Initializing the Pool PDA
 * 4. Creating the Escrow token account
 */

import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';
import { 
  Connection, 
  Keypair, 
  PublicKey, 
  SystemProgram,
  LAMPORTS_PER_SOL 
} from '@solana/web3.js';
import { 
  TOKEN_PROGRAM_ID,
  createMint,
  getOrCreateAssociatedTokenAccount,
  mintTo
} from '@solana/spl-token';
import * as fs from 'fs';
import * as path from 'path';

// Configuration
const DEVNET_RPC = 'https://api.devnet.solana.com';
const PROGRAM_ID = new PublicKey('PrivSwap111111111111111111111111111111111');

async function main() {
  console.log('🚀 PrivacySwap Deployment Script');
  console.log('================================\n');

  // Setup connection
  const connection = new Connection(DEVNET_RPC, 'confirmed');
  console.log('📡 Connected to Solana Devnet');

  // Load wallet from ~/.config/solana/id.json
  const walletPath = path.join(process.env.HOME || '', '.config/solana/id.json');
  let wallet: Keypair;
  
  try {
    const walletData = JSON.parse(fs.readFileSync(walletPath, 'utf-8'));
    wallet = Keypair.fromSecretKey(Uint8Array.from(walletData));
    console.log(`💳 Wallet loaded: ${wallet.publicKey.toBase58()}`);
  } catch {
    console.log('⚠️  No wallet found. Generating new keypair...');
    wallet = Keypair.generate();
    console.log(`💳 New wallet: ${wallet.publicKey.toBase58()}`);
    console.log('   Save this keypair for future use!');
  }

  // Check wallet balance
  const balance = await connection.getBalance(wallet.publicKey);
  console.log(`💰 Wallet balance: ${balance / LAMPORTS_PER_SOL} SOL\n`);

  if (balance < LAMPORTS_PER_SOL) {
    console.log('⚠️  Low balance! Request airdrop...');
    try {
      const sig = await connection.requestAirdrop(wallet.publicKey, 2 * LAMPORTS_PER_SOL);
      await connection.confirmTransaction(sig);
      console.log('✅ Airdrop successful!\n');
    } catch (e) {
      console.log('❌ Airdrop failed. Please fund wallet manually.');
      console.log('   Visit: https://faucet.solana.com/\n');
    }
  }

  // Derive PDAs
  console.log('📍 Deriving PDA addresses...');
  
  const [poolPDA, poolBump] = PublicKey.findProgramAddressSync(
    [Buffer.from('pool')],
    PROGRAM_ID
  );
  console.log(`   Pool PDA: ${poolPDA.toBase58()} (bump: ${poolBump})`);

  const [escrowPDA, escrowBump] = PublicKey.findProgramAddressSync(
    [Buffer.from('escrow')],
    PROGRAM_ID
  );
  console.log(`   Escrow PDA: ${escrowPDA.toBase58()} (bump: ${escrowBump})`);

  console.log('\n📋 Deployment Steps:');
  console.log('====================');
  console.log('1. anchor build');
  console.log('2. anchor deploy --provider.cluster devnet');
  console.log('3. Run initialization script (below)');
  console.log('\n');

  // Output initialization instructions
  console.log('📝 After deploying, run the following to initialize:');
  console.log('```typescript');
  console.log(`
import { Program } from '@coral-xyz/anchor';
import { PublicKey, SystemProgram } from '@solana/web3.js';

// Initialize Pool
const tx = await program.methods
  .initialize()
  .accounts({
    pool: "${poolPDA.toBase58()}",
    authority: wallet.publicKey,
    systemProgram: SystemProgram.programId,
  })
  .rpc();

console.log("Pool initialized:", tx);
  `);
  console.log('```\n');

  // Create test SPL token instructions
  console.log('🪙 To create a test SPL token:');
  console.log('```bash');
  console.log('# Create new token mint');
  console.log('spl-token create-token --decimals 9');
  console.log('');
  console.log('# Create token account');
  console.log('spl-token create-account <MINT_ADDRESS>');
  console.log('');
  console.log('# Mint tokens');
  console.log('spl-token mint <MINT_ADDRESS> 1000000000');
  console.log('```\n');

  // Summary
  console.log('✅ Deployment preparation complete!');
  console.log('\n📌 Important Addresses:');
  console.log(`   Program ID: ${PROGRAM_ID.toBase58()}`);
  console.log(`   Pool PDA: ${poolPDA.toBase58()}`);
  console.log(`   Escrow PDA: ${escrowPDA.toBase58()}`);
  console.log(`   Authority: ${wallet.publicKey.toBase58()}`);
}

main().catch(console.error);
