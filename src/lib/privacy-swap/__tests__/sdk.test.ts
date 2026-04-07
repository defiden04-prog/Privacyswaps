import { PrivacySwapSDK } from '../sdk';
import { NATIVE_SOL_MINT, DEVNET_USDC_MINT, DEVNET_USDT_MINT, DEVNET_TOKENS } from '../types';
import { PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';

describe('PrivacySwapSDK', () => {
  let sdk: PrivacySwapSDK;

  beforeEach(() => {
    sdk = new PrivacySwapSDK();
  });

  describe('Token Info and Decimals', () => {
    test('should get SOL token info', () => {
      const tokenInfo = sdk.getTokenInfo(NATIVE_SOL_MINT);
      expect(tokenInfo).toBeDefined();
      expect(tokenInfo?.symbol).toBe('SOL');
      expect(tokenInfo?.decimals).toBe(9);
    });

    test('should get USDC token info', () => {
      const tokenInfo = sdk.getTokenInfo(DEVNET_USDC_MINT);
      expect(tokenInfo).toBeDefined();
      expect(tokenInfo?.symbol).toBe('USDC');
      expect(tokenInfo?.decimals).toBe(6);
    });

    test('should get USDT token info', () => {
      const tokenInfo = sdk.getTokenInfo(DEVNET_USDT_MINT);
      expect(tokenInfo).toBeDefined();
      expect(tokenInfo?.symbol).toBe('USDT');
      expect(tokenInfo?.decimals).toBe(6);
    });

    test('should return undefined for unknown token', () => {
      const tokenInfo = sdk.getTokenInfo('UnknownMint123');
      expect(tokenInfo).toBeUndefined();
    });

    test('should get correct decimals for each token', () => {
      expect(sdk.getTokenDecimals(NATIVE_SOL_MINT)).toBe(9);
      expect(sdk.getTokenDecimals(DEVNET_USDC_MINT)).toBe(6);
      expect(sdk.getTokenDecimals(DEVNET_USDT_MINT)).toBe(6);
      expect(sdk.getTokenDecimals('Unknown')).toBe(9); // default
    });
  });

  describe('Unit Conversion', () => {
    test('should convert SOL to lamports correctly', () => {
      const amount = 1.5;
      const lamports = sdk.toSmallestUnit(amount, NATIVE_SOL_MINT);
      expect(lamports).toBe(BigInt(1500000000)); // 1.5 * 10^9
    });

    test('should convert USDC to smallest unit correctly', () => {
      const amount = 100;
      const smallestUnit = sdk.toSmallestUnit(amount, DEVNET_USDC_MINT);
      expect(smallestUnit).toBe(BigInt(100000000)); // 100 * 10^6
    });

    test('should convert USDT to smallest unit correctly', () => {
      const amount = 50.25;
      const smallestUnit = sdk.toSmallestUnit(amount, DEVNET_USDT_MINT);
      expect(smallestUnit).toBe(BigInt(50250000)); // 50.25 * 10^6
    });

    test('should convert from smallest unit back to display amount for SOL', () => {
      const lamports = BigInt(1500000000);
      const amount = sdk.fromSmallestUnit(lamports, NATIVE_SOL_MINT);
      expect(amount).toBe(1.5);
    });

    test('should convert from smallest unit back to display amount for USDC', () => {
      const smallestUnit = BigInt(100000000);
      const amount = sdk.fromSmallestUnit(smallestUnit, DEVNET_USDC_MINT);
      expect(amount).toBe(100);
    });

    test('should handle decimal precision correctly', () => {
      const amount = 0.123456789;
      const lamports = sdk.toSmallestUnit(amount, NATIVE_SOL_MINT);
      const backToAmount = sdk.fromSmallestUnit(lamports, NATIVE_SOL_MINT);
      expect(backToAmount).toBeCloseTo(amount, 9);
    });
  });

  describe('Privacy Note Generation', () => {
    test('should generate note with correct structure for SOL', () => {
      const amount = BigInt(1000000000); // 1 SOL
      const note = sdk.generateNote(amount, NATIVE_SOL_MINT);

      expect(note.secret).toHaveLength(32);
      expect(note.nullifier).toHaveLength(32);
      expect(note.commitment).toHaveLength(32);
      expect(note.amount).toBe(amount);
      expect(note.mint).toBe(NATIVE_SOL_MINT);
      expect(note.noteString).toBeTruthy();
    });

    test('should generate note with correct structure for USDC', () => {
      const amount = BigInt(100000000); // 100 USDC
      const note = sdk.generateNote(amount, DEVNET_USDC_MINT);

      expect(note.secret).toHaveLength(32);
      expect(note.nullifier).toHaveLength(32);
      expect(note.commitment).toHaveLength(32);
      expect(note.amount).toBe(amount);
      expect(note.mint).toBe(DEVNET_USDC_MINT);
      expect(note.noteString).toBeTruthy();
    });

    test('should generate unique notes each time', () => {
      const amount = BigInt(1000000000);
      const note1 = sdk.generateNote(amount, NATIVE_SOL_MINT);
      const note2 = sdk.generateNote(amount, NATIVE_SOL_MINT);

      expect(note1.noteString).not.toBe(note2.noteString);
      expect(note1.secret).not.toEqual(note2.secret);
      expect(note1.nullifier).not.toEqual(note2.nullifier);
    });
  });

  describe('Privacy Note Parsing', () => {
    test('should parse note string back to note object for SOL', () => {
      const amount = BigInt(1000000000);
      const originalNote = sdk.generateNote(amount, NATIVE_SOL_MINT);
      const parsedNote = sdk.parseNote(originalNote.noteString);

      expect(parsedNote.secret).toEqual(originalNote.secret);
      expect(parsedNote.nullifier).toEqual(originalNote.nullifier);
      expect(parsedNote.commitment).toEqual(originalNote.commitment);
      expect(parsedNote.amount).toBe(originalNote.amount);
      expect(parsedNote.mint).toBe(originalNote.mint);
    });

    test('should parse note string back to note object for USDC', () => {
      const amount = BigInt(50000000);
      const originalNote = sdk.generateNote(amount, DEVNET_USDC_MINT);
      const parsedNote = sdk.parseNote(originalNote.noteString);

      expect(parsedNote.secret).toEqual(originalNote.secret);
      expect(parsedNote.nullifier).toEqual(originalNote.nullifier);
      expect(parsedNote.amount).toBe(originalNote.amount);
      expect(parsedNote.mint).toBe(originalNote.mint);
    });

    test('should parse note string back to note object for USDT', () => {
      const amount = BigInt(25500000);
      const originalNote = sdk.generateNote(amount, DEVNET_USDT_MINT);
      const parsedNote = sdk.parseNote(originalNote.noteString);

      expect(parsedNote.secret).toEqual(originalNote.secret);
      expect(parsedNote.nullifier).toEqual(originalNote.nullifier);
      expect(parsedNote.amount).toBe(originalNote.amount);
      expect(parsedNote.mint).toBe(originalNote.mint);
    });
  });

  describe('Commitment Hash', () => {
    test('should compute same commitment for same secret and nullifier', () => {
      const secret = new Uint8Array(32).fill(1);
      const nullifier = new Uint8Array(32).fill(2);

      const commitment1 = sdk.computeCommitment(secret, nullifier);
      const commitment2 = sdk.computeCommitment(secret, nullifier);

      expect(commitment1).toEqual(commitment2);
    });

    test('should compute different commitment for different inputs', () => {
      const secret1 = new Uint8Array(32).fill(1);
      const secret2 = new Uint8Array(32).fill(2);
      const nullifier = new Uint8Array(32).fill(3);

      const commitment1 = sdk.computeCommitment(secret1, nullifier);
      const commitment2 = sdk.computeCommitment(secret2, nullifier);

      expect(commitment1).not.toEqual(commitment2);
    });

    test('should convert commitment to base58', () => {
      const commitment = new Uint8Array(32).fill(1);
      const base58 = sdk.commitmentToBase58(commitment);
      expect(typeof base58).toBe('string');
      expect(base58.length).toBeGreaterThan(0);
    });

    test('should convert commitment to hex', () => {
      const commitment = new Uint8Array(32).fill(255);
      const hex = sdk.commitmentToHex(commitment);
      expect(hex).toBe('f'.repeat(64));
    });
  });

  describe('PDA Derivation', () => {
    test('should derive escrow PDA consistently', async () => {
      const [pda1, bump1] = await sdk.getEscrowPDA();
      const [pda2, bump2] = await sdk.getEscrowPDA();

      expect(pda1.toBase58()).toBe(pda2.toBase58());
      expect(bump1).toBe(bump2);
    });

    test('should derive commitment PDA consistently', async () => {
      const commitment = new Uint8Array(32).fill(1);
      const [pda1, bump1] = await sdk.getCommitmentPDA(commitment);
      const [pda2, bump2] = await sdk.getCommitmentPDA(commitment);

      expect(pda1.toBase58()).toBe(pda2.toBase58());
      expect(bump1).toBe(bump2);
    });

    test('should derive different PDAs for different commitments', async () => {
      const commitment1 = new Uint8Array(32).fill(1);
      const commitment2 = new Uint8Array(32).fill(2);

      const [pda1] = await sdk.getCommitmentPDA(commitment1);
      const [pda2] = await sdk.getCommitmentPDA(commitment2);

      expect(pda1.toBase58()).not.toBe(pda2.toBase58());
    });
  });

  describe('Amount Formatting', () => {
    test('should format SOL amount correctly', () => {
      const amount = BigInt(1500000000); // 1.5 SOL
      const formatted = sdk.formatAmount(amount, NATIVE_SOL_MINT);
      expect(formatted).toBe('1.5000 SOL');
    });

    test('should format USDC amount correctly', () => {
      const amount = BigInt(100000000); // 100 USDC
      const formatted = sdk.formatAmount(amount, DEVNET_USDC_MINT);
      expect(formatted).toBe('100.00 USDC');
    });

    test('should format USDT amount correctly', () => {
      const amount = BigInt(50250000); // 50.25 USDT
      const formatted = sdk.formatAmount(amount, DEVNET_USDT_MINT);
      expect(formatted).toBe('50.25 USDT');
    });

    test('should format small amounts correctly', () => {
      const amount = BigInt(100000); // 0.0001 SOL
      const formatted = sdk.formatAmount(amount, NATIVE_SOL_MINT);
      expect(formatted).toBe('0.0001 SOL');
    });
  });

  describe('Legacy Methods', () => {
    test('should convert lamports to SOL', () => {
      const lamports = BigInt(LAMPORTS_PER_SOL);
      const sol = sdk.lamportsToSol(lamports);
      expect(sol).toBe(1);
    });

    test('should convert SOL to lamports', () => {
      const sol = 2.5;
      const lamports = sdk.solToLamports(sol);
      expect(lamports).toBe(BigInt(2500000000));
    });
  });

  describe('Connection and SDK State', () => {
    test('should provide connection instance', () => {
      const connection = sdk.getConnection();
      expect(connection).toBeDefined();
      expect(connection.rpcEndpoint).toContain('devnet');
    });

    test('should use devnet RPC by default', () => {
      const connection = sdk.getConnection();
      expect(connection.rpcEndpoint).toBe('https://api.devnet.solana.com');
    });
  });
});
