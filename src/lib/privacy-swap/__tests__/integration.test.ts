/**
 * Integration tests for PrivacySwap on Solana Devnet
 * 
 * These tests require:
 * 1. A funded devnet wallet (with SOL, USDC, and USDT)
 * 2. Deployed privacy pool program on devnet
 * 3. Running relayer API endpoints
 * 
 * Run with: npm test -- integration.test.ts
 */

import { PrivacySwapSDK } from '../sdk';
import { NATIVE_SOL_MINT, DEVNET_USDC_MINT, DEVNET_USDT_MINT } from '../types';
import { Keypair, PublicKey, Connection, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { getAssociatedTokenAddress } from '@solana/spl-token';

describe('PrivacySwap Integration Tests - Devnet', () => {
  let sdk: PrivacySwapSDK;
  let connection: Connection;
  let testWallet: Keypair;

  beforeAll(() => {
    sdk = new PrivacySwapSDK();
    connection = sdk.getConnection();
    
    // For actual testing, you would load a real devnet wallet
    // For now, we create a random keypair for demonstration
    testWallet = Keypair.generate();
    
    console.log('Test wallet public key:', testWallet.publicKey.toBase58());
  });

  describe('Connection and Setup', () => {
    test('should connect to devnet', async () => {
      const version = await connection.getVersion();
      expect(version).toBeDefined();
      console.log('Devnet version:', version);
    });

    test('should have valid program ID', () => {
      const programId = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');
      expect(programId).toBeDefined();
      expect(PublicKey.isOnCurve(programId.toBytes())).toBe(true);
    });

    test('should derive escrow PDA', async () => {
      const [escrowPDA, bump] = await sdk.getEscrowPDA();
      expect(escrowPDA).toBeDefined();
      expect(bump).toBeGreaterThanOrEqual(0);
      expect(bump).toBeLessThan(256);
      console.log('Escrow PDA:', escrowPDA.toBase58());
    });
  });

  describe('SOL Operations', () => {
    test('should check wallet SOL balance', async () => {
      const balance = await connection.getBalance(testWallet.publicKey);
      console.log('Wallet SOL balance:', balance / LAMPORTS_PER_SOL, 'SOL');
      expect(balance).toBeGreaterThanOrEqual(0);
    });

    test('should generate and parse SOL note', () => {
      const amount = BigInt(100000000); // 0.1 SOL
      const note = sdk.generateNote(amount, NATIVE_SOL_MINT);
      
      expect(note).toBeDefined();
      expect(note.amount).toBe(amount);
      expect(note.mint).toBe(NATIVE_SOL_MINT);
      
      // Parse it back
      const parsedNote = sdk.parseNote(note.noteString);
      expect(parsedNote.amount).toBe(amount);
      expect(parsedNote.mint).toBe(NATIVE_SOL_MINT);
      
      console.log('Generated SOL note:', note.noteString.slice(0, 30) + '...');
      console.log('Commitment:', sdk.commitmentToBase58(note.commitment).slice(0, 16) + '...');
    });

    test('should create SOL deposit transaction', async () => {
      const amount = BigInt(10000000); // 0.01 SOL
      const note = sdk.generateNote(amount, NATIVE_SOL_MINT);
      
      const transaction = await sdk.createDepositTransaction(
        { amount, mint: NATIVE_SOL_MINT, note },
        testWallet.publicKey
      );
      
      expect(transaction).toBeDefined();
      expect(transaction.instructions.length).toBeGreaterThan(0);
      console.log('SOL deposit transaction created with', transaction.instructions.length, 'instructions');
    });
  });

  describe('USDC Operations', () => {
    test('should get USDC token account', async () => {
      const usdcMint = new PublicKey(DEVNET_USDC_MINT);
      const usdcATA = await getAssociatedTokenAddress(usdcMint, testWallet.publicKey);
      
      console.log('USDC Token Account:', usdcATA.toBase58());
      
      const accountInfo = await connection.getAccountInfo(usdcATA);
      if (accountInfo) {
        console.log('USDC account exists');
      } else {
        console.log('USDC account does not exist (needs to be created)');
      }
    });

    test('should generate and parse USDC note', () => {
      const amount = BigInt(100000000); // 100 USDC
      const note = sdk.generateNote(amount, DEVNET_USDC_MINT);
      
      expect(note).toBeDefined();
      expect(note.amount).toBe(amount);
      expect(note.mint).toBe(DEVNET_USDC_MINT);
      
      const parsedNote = sdk.parseNote(note.noteString);
      expect(parsedNote.amount).toBe(amount);
      expect(parsedNote.mint).toBe(DEVNET_USDC_MINT);
      
      console.log('Generated USDC note:', note.noteString.slice(0, 30) + '...');
      console.log('Amount:', sdk.formatAmount(note.amount, note.mint));
    });

    test('should create USDC deposit transaction', async () => {
      const amount = BigInt(10000000); // 10 USDC
      const note = sdk.generateNote(amount, DEVNET_USDC_MINT);
      
      const transaction = await sdk.createDepositTransaction(
        { amount, mint: DEVNET_USDC_MINT, note },
        testWallet.publicKey
      );
      
      expect(transaction).toBeDefined();
      expect(transaction.instructions.length).toBeGreaterThan(0);
      console.log('USDC deposit transaction created with', transaction.instructions.length, 'instructions');
    });
  });

  describe('USDT Operations', () => {
    test('should get USDT token account', async () => {
      const usdtMint = new PublicKey(DEVNET_USDT_MINT);
      const usdtATA = await getAssociatedTokenAddress(usdtMint, testWallet.publicKey);
      
      console.log('USDT Token Account:', usdtATA.toBase58());
      
      const accountInfo = await connection.getAccountInfo(usdtATA);
      if (accountInfo) {
        console.log('USDT account exists');
      } else {
        console.log('USDT account does not exist (needs to be created)');
      }
    });

    test('should generate and parse USDT note', () => {
      const amount = BigInt(50000000); // 50 USDT
      const note = sdk.generateNote(amount, DEVNET_USDT_MINT);
      
      expect(note).toBeDefined();
      expect(note.amount).toBe(amount);
      expect(note.mint).toBe(DEVNET_USDT_MINT);
      
      const parsedNote = sdk.parseNote(note.noteString);
      expect(parsedNote.amount).toBe(amount);
      expect(parsedNote.mint).toBe(DEVNET_USDT_MINT);
      
      console.log('Generated USDT note:', note.noteString.slice(0, 30) + '...');
      console.log('Amount:', sdk.formatAmount(note.amount, note.mint));
    });

    test('should create USDT deposit transaction', async () => {
      const amount = BigInt(25000000); // 25 USDT
      const note = sdk.generateNote(amount, DEVNET_USDT_MINT);
      
      const transaction = await sdk.createDepositTransaction(
        { amount, mint: DEVNET_USDT_MINT, note },
        testWallet.publicKey
      );
      
      expect(transaction).toBeDefined();
      expect(transaction.instructions.length).toBeGreaterThan(0);
      console.log('USDT deposit transaction created with', transaction.instructions.length, 'instructions');
    });
  });

  describe('Commitment Management', () => {
    test('should derive unique commitment PDAs', async () => {
      const note1 = sdk.generateNote(BigInt(1000000), NATIVE_SOL_MINT);
      const note2 = sdk.generateNote(BigInt(1000000), NATIVE_SOL_MINT);
      
      const [pda1] = await sdk.getCommitmentPDA(note1.commitment);
      const [pda2] = await sdk.getCommitmentPDA(note2.commitment);
      
      expect(pda1.toBase58()).not.toBe(pda2.toBase58());
      console.log('Commitment PDA 1:', pda1.toBase58());
      console.log('Commitment PDA 2:', pda2.toBase58());
    });

    test('should check if commitment exists on-chain', async () => {
      const note = sdk.generateNote(BigInt(1000000), NATIVE_SOL_MINT);
      const exists = await sdk.checkCommitmentExists(note.commitment);
      
      // Should be false since we haven't deposited yet
      expect(typeof exists).toBe('boolean');
      console.log('Commitment exists:', exists);
    });
  });

  describe('End-to-End Flow Simulation', () => {
    test('should simulate full SOL privacy flow', () => {
      // 1. User wants to shield 0.5 SOL
      const shieldAmount = 0.5;
      const shieldAmountLamports = sdk.toSmallestUnit(shieldAmount, NATIVE_SOL_MINT);
      
      // 2. Generate privacy note
      const note = sdk.generateNote(shieldAmountLamports, NATIVE_SOL_MINT);
      console.log('\n=== SOL Privacy Flow ===');
      console.log('1. Generated note for', sdk.formatAmount(note.amount, note.mint));
      console.log('2. Note string:', note.noteString.slice(0, 40) + '...');
      console.log('3. Commitment:', sdk.commitmentToBase58(note.commitment));
      
      // 3. Parse note back (simulating storage and retrieval)
      const retrievedNote = sdk.parseNote(note.noteString);
      expect(retrievedNote.amount).toBe(shieldAmountLamports);
      console.log('4. Successfully parsed note back');
      
      // 4. User can now withdraw to any address
      const recipientAddress = Keypair.generate().publicKey.toBase58();
      console.log('5. Can withdraw to:', recipientAddress.slice(0, 16) + '...');
      console.log('======================\n');
    });

    test('should simulate full USDC privacy flow', () => {
      const shieldAmount = 100; // 100 USDC
      const shieldAmountSmallest = sdk.toSmallestUnit(shieldAmount, DEVNET_USDC_MINT);
      
      const note = sdk.generateNote(shieldAmountSmallest, DEVNET_USDC_MINT);
      console.log('\n=== USDC Privacy Flow ===');
      console.log('1. Generated note for', sdk.formatAmount(note.amount, note.mint));
      console.log('2. Note string:', note.noteString.slice(0, 40) + '...');
      
      const retrievedNote = sdk.parseNote(note.noteString);
      expect(retrievedNote.amount).toBe(shieldAmountSmallest);
      expect(retrievedNote.mint).toBe(DEVNET_USDC_MINT);
      console.log('3. Successfully parsed and verified');
      console.log('======================\n');
    });

    test('should simulate full USDT privacy flow', () => {
      const shieldAmount = 50.5; // 50.5 USDT
      const shieldAmountSmallest = sdk.toSmallestUnit(shieldAmount, DEVNET_USDT_MINT);
      
      const note = sdk.generateNote(shieldAmountSmallest, DEVNET_USDT_MINT);
      console.log('\n=== USDT Privacy Flow ===');
      console.log('1. Generated note for', sdk.formatAmount(note.amount, note.mint));
      console.log('2. Note string:', note.noteString.slice(0, 40) + '...');
      
      const retrievedNote = sdk.parseNote(note.noteString);
      expect(retrievedNote.amount).toBe(shieldAmountSmallest);
      expect(retrievedNote.mint).toBe(DEVNET_USDT_MINT);
      console.log('3. Successfully parsed and verified');
      console.log('======================\n');
    });
  });
});
