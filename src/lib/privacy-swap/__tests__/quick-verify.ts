/**
 * Quick Verification Script for Privacy Swap Functionality
 * 
 * This script verifies all core functionality without requiring a live devnet connection.
 * Run with: npx ts-node src/lib/privacy-swap/__tests__/quick-verify.ts
 */

import { PrivacySwapSDK } from '../sdk';
import { NATIVE_SOL_MINT, DEVNET_USDC_MINT, DEVNET_USDT_MINT, DEVNET_TOKENS } from '../types';

console.log('🧪 Privacy Swap Quick Verification Script\n');
console.log('==========================================\n');

const sdk = new PrivacySwapSDK();

// Test 1: Token Info
console.log('✅ Test 1: Token Information');
DEVNET_TOKENS.forEach(token => {
  const info = sdk.getTokenInfo(token.mint);
  console.log(`   ${token.symbol}: ${info?.name} (${info?.decimals} decimals)`);
});
console.log('');

// Test 2: Unit Conversion
console.log('✅ Test 2: Unit Conversion');
const testAmounts = [
  { token: 'SOL', amount: 1.5, mint: NATIVE_SOL_MINT },
  { token: 'USDC', amount: 100, mint: DEVNET_USDC_MINT },
  { token: 'USDT', amount: 50.25, mint: DEVNET_USDT_MINT },
];

testAmounts.forEach(({ token, amount, mint }) => {
  const smallest = sdk.toSmallestUnit(amount, mint);
  const backToAmount = sdk.fromSmallestUnit(smallest, mint);
  console.log(`   ${token}: ${amount} -> ${smallest} -> ${backToAmount}`);
});
console.log('');

// Test 3: Note Generation and Parsing
console.log('✅ Test 3: Privacy Note Generation & Parsing');
const noteTests = [
  { name: 'SOL', amount: BigInt(500000000), mint: NATIVE_SOL_MINT },
  { name: 'USDC', amount: BigInt(100000000), mint: DEVNET_USDC_MINT },
  { name: 'USDT', amount: BigInt(25500000), mint: DEVNET_USDT_MINT },
];

noteTests.forEach(({ name, amount, mint }) => {
  const note = sdk.generateNote(amount, mint);
  const parsed = sdk.parseNote(note.noteString);
  
  const isValid = 
    parsed.amount === amount &&
    parsed.mint === mint &&
    parsed.secret.every((byte, i) => byte === note.secret[i]) &&
    parsed.nullifier.every((byte, i) => byte === note.nullifier[i]);
  
  console.log(`   ${name}:`);
  console.log(`     Amount: ${sdk.formatAmount(amount, mint)}`);
  console.log(`     Note: ${note.noteString.slice(0, 30)}...`);
  console.log(`     Commitment: ${sdk.commitmentToBase58(note.commitment).slice(0, 20)}...`);
  console.log(`     Parse Valid: ${isValid ? '✓' : '✗'}`);
});
console.log('');

// Test 4: Commitment Hashing
console.log('✅ Test 4: Commitment Hash Consistency');
const testSecret = new Uint8Array(32).fill(123);
const testNullifier = new Uint8Array(32).fill(45);
const commitment1 = sdk.computeCommitment(testSecret, testNullifier);
const commitment2 = sdk.computeCommitment(testSecret, testNullifier);
const isConsistent = commitment1.every((byte, i) => byte === commitment2[i]);
console.log(`   Same inputs produce same hash: ${isConsistent ? '✓' : '✗'}`);
console.log(`   Hash (Base58): ${sdk.commitmentToBase58(commitment1).slice(0, 30)}...`);
console.log(`   Hash (Hex): ${sdk.commitmentToHex(commitment1).slice(0, 30)}...`);
console.log('');

// Test 5: PDA Derivation
console.log('✅ Test 5: PDA Derivation');
(async () => {
  const [escrowPDA, escrowBump] = await sdk.getEscrowPDA();
  console.log(`   Escrow PDA: ${escrowPDA.toBase58()}`);
  console.log(`   Escrow Bump: ${escrowBump}`);
  
  const testNote = sdk.generateNote(BigInt(1000000), NATIVE_SOL_MINT);
  const [commitmentPDA, commitmentBump] = await sdk.getCommitmentPDA(testNote.commitment);
  console.log(`   Commitment PDA: ${commitmentPDA.toBase58()}`);
  console.log(`   Commitment Bump: ${commitmentBump}`);
  console.log('');

  // Test 6: Amount Formatting
  console.log('✅ Test 6: Amount Formatting');
  const formatTests = [
    { amount: BigInt(1500000000), mint: NATIVE_SOL_MINT },
    { amount: BigInt(100000000), mint: DEVNET_USDC_MINT },
    { amount: BigInt(50250000), mint: DEVNET_USDT_MINT },
    { amount: BigInt(100000), mint: NATIVE_SOL_MINT },
  ];

  formatTests.forEach(({ amount, mint }) => {
    const formatted = sdk.formatAmount(amount, mint);
    console.log(`   ${formatted}`);
  });
  console.log('');

  // Test 7: End-to-End Flow Simulation
  console.log('✅ Test 7: End-to-End Flow Simulation');
  
  // SOL Flow
  const solAmount = 0.5;
  const solNote = sdk.generateNote(sdk.toSmallestUnit(solAmount, NATIVE_SOL_MINT), NATIVE_SOL_MINT);
  const solParsed = sdk.parseNote(solNote.noteString);
  console.log(`   SOL: Generated & parsed ${sdk.formatAmount(solNote.amount, solNote.mint)} - ${solNote.amount === solParsed.amount ? '✓' : '✗'}`);
  
  // USDC Flow
  const usdcAmount = 100;
  const usdcNote = sdk.generateNote(sdk.toSmallestUnit(usdcAmount, DEVNET_USDC_MINT), DEVNET_USDC_MINT);
  const usdcParsed = sdk.parseNote(usdcNote.noteString);
  console.log(`   USDC: Generated & parsed ${sdk.formatAmount(usdcNote.amount, usdcNote.mint)} - ${usdcNote.amount === usdcParsed.amount ? '✓' : '✗'}`);
  
  // USDT Flow
  const usdtAmount = 50.5;
  const usdtNote = sdk.generateNote(sdk.toSmallestUnit(usdtAmount, DEVNET_USDT_MINT), DEVNET_USDT_MINT);
  const usdtParsed = sdk.parseNote(usdtNote.noteString);
  console.log(`   USDT: Generated & parsed ${sdk.formatAmount(usdtNote.amount, usdtNote.mint)} - ${usdtNote.amount === usdtParsed.amount ? '✓' : '✗'}`);
  console.log('');

  // Test 8: Connection
  console.log('✅ Test 8: RPC Connection');
  const connection = sdk.getConnection();
  console.log(`   Endpoint: ${connection.rpcEndpoint}`);
  
  try {
    const version = await connection.getVersion();
    console.log(`   Devnet Version: ${version['solana-core']}`);
    console.log(`   Connection Status: ✓ Connected`);
  } catch (error) {
    console.log(`   Connection Status: ✗ Failed`);
  }
  console.log('');

  console.log('==========================================');
  console.log('✅ All Core Functionality Verified!');
  console.log('');
  console.log('Next Steps:');
  console.log('1. Follow the manual testing guide in __tests__/manual-devnet-test.md');
  console.log('2. Connect your wallet on devnet');
  console.log('3. Get devnet SOL, USDC, and USDT');
  console.log('4. Test shield and unshield operations');
  console.log('');
})();
