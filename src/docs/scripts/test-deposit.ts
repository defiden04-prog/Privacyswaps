/**
 * PrivacySwap - Test Deposit Script
 * File: scripts/test-deposit.ts
 * 
 * Demonstrates the full deposit (shielding) flow
 */

import { 
  Connection, 
  Keypair, 
  PublicKey, 
  Transaction,
  SystemProgram,
  LAMPORTS_PER_SOL,
  sendAndConfirmTransaction
} from '@solana/web3.js';
import * as nacl from 'tweetnacl';
import bs58 from 'bs58';

// Configuration
const DEVNET_RPC = 'https://api.devnet.solana.com';
const PROGRAM_ID = new PublicKey('PrivSwap111111111111111111111111111111111');

// SDK Functions (copied from client SDK)
function generateNote(amount: bigint, mint: string) {
  const secret = nacl.randomBytes(32);
  const nullifier = nacl.randomBytes(32);
  const commitment = computeCommitment(secret, nullifier);
  
  const noteData = new Uint8Array(64 + 8 + mint.length);
  noteData.set(secret, 0);
  noteData.set(nullifier, 32);
  
  const amountBytes = new Uint8Array(8);
  let tempAmount = amount;
  for (let i = 7; i >= 0; i--) {
    amountBytes[i] = Number(tempAmount & BigInt(0xff));
    tempAmount = tempAmount >> BigInt(8);
  }
  noteData.set(amountBytes, 64);
  
  const mintBytes = new TextEncoder().encode(mint);
  noteData.set(mintBytes, 72);
  
  const noteString = bs58.encode(noteData.slice(0, 72 + mintBytes.length));

  return {
    secret,
    nullifier,
    commitment,
    amount,
    mint,
    noteString
  };
}

function computeCommitment(secret: Uint8Array, nullifier: Uint8Array): Uint8Array {
  const combined = new Uint8Array(64);
  combined.set(secret, 0);
  combined.set(nullifier, 32);
  return nacl.hash(combined).slice(0, 32);
}

function commitmentToBase58(commitment: Uint8Array): string {
  return bs58.encode(commitment);
}

async function main() {
  console.log('🧪 PrivacySwap - Test Deposit');
  console.log('============================\n');

  const connection = new Connection(DEVNET_RPC, 'confirmed');
  
  // Generate test wallet
  const wallet = Keypair.generate();
  console.log(`💳 Test Wallet: ${wallet.publicKey.toBase58()}`);

  // Request airdrop
  console.log('💰 Requesting airdrop...');
  try {
    const sig = await connection.requestAirdrop(wallet.publicKey, 2 * LAMPORTS_PER_SOL);
    await connection.confirmTransaction(sig);
    console.log('✅ Airdrop received!\n');
  } catch {
    console.log('❌ Airdrop failed. Devnet may be congested.\n');
    return;
  }

  // Generate privacy note
  const depositAmount = BigInt(0.1 * LAMPORTS_PER_SOL); // 0.1 SOL
  const mint = 'So11111111111111111111111111111111111111112'; // Native SOL
  
  console.log('🔐 Generating privacy note...');
  const note = generateNote(depositAmount, mint);
  
  console.log(`   Amount: ${Number(depositAmount) / LAMPORTS_PER_SOL} SOL`);
  console.log(`   Commitment: ${commitmentToBase58(note.commitment)}`);
  console.log(`   Note String: ${note.noteString.slice(0, 40)}...`);
  console.log('');

  // Derive PDAs
  const [poolPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('pool')],
    PROGRAM_ID
  );
  
  const [commitmentPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('commitment'), note.commitment],
    PROGRAM_ID
  );

  const [escrowPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('escrow')],
    PROGRAM_ID
  );

  console.log('📍 PDA Addresses:');
  console.log(`   Pool: ${poolPDA.toBase58()}`);
  console.log(`   Commitment: ${commitmentPDA.toBase58()}`);
  console.log(`   Escrow: ${escrowPDA.toBase58()}`);
  console.log('');

  // In production, this would call the actual program instruction
  // For MVP demo, we simulate the deposit

  console.log('📝 Simulated Deposit Transaction:');
  console.log('```');
  console.log(`program.methods`);
  console.log(`  .deposit(`);
  console.log(`    Array.from(commitment),  // [u8; 32]`);
  console.log(`    new BN(${depositAmount.toString()})  // amount in lamports`);
  console.log(`  )`);
  console.log(`  .accounts({`);
  console.log(`    pool: "${poolPDA.toBase58()}",`);
  console.log(`    commitment: "${commitmentPDA.toBase58()}",`);
  console.log(`    depositor: "${wallet.publicKey.toBase58()}",`);
  console.log(`    depositorTokenAccount: "<USER_ATA>",`);
  console.log(`    escrowTokenAccount: "${escrowPDA.toBase58()}",`);
  console.log(`    tokenProgram: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",`);
  console.log(`    systemProgram: "11111111111111111111111111111111"`);
  console.log(`  })`);
  console.log(`  .rpc();`);
  console.log('```\n');

  // Save note for withdrawal test
  console.log('💾 SAVE THIS NOTE FOR WITHDRAWAL:');
  console.log('================================');
  console.log(note.noteString);
  console.log('================================\n');

  console.log('✅ Test deposit simulation complete!');
  console.log('   To perform actual deposit, deploy the program first.');
}

main().catch(console.error);
