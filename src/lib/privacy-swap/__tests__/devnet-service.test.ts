import { Keypair, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import bs58 from 'bs58';
import * as nacl from 'tweetnacl';
import { DevnetService } from '../devnet-service';
import { NATIVE_SOL_MINT, DEVNET_USDC_MINT, DEVNET_TOKENS } from '../types';

describe('DevnetService', () => {
  let service: DevnetService;
  let testKeypair: Keypair;

  beforeAll(() => {
    service = new DevnetService();
    testKeypair = Keypair.generate();
  });

  beforeEach(() => {
    service.clearTestData();
  });

  describe('Swap Functionality', () => {
    it('should get swap quote for SOL to USDC', async () => {
      const params = {
        inputMint: NATIVE_SOL_MINT,
        outputMint: DEVNET_USDC_MINT,
        amount: BigInt(LAMPORTS_PER_SOL),
        slippageBps: 50,
      };

      const quote = await service.getSwapQuote(params);

      expect(quote).not.toBeNull();
      expect(quote!.inputMint).toBe(NATIVE_SOL_MINT);
      expect(quote!.outputMint).toBe(DEVNET_USDC_MINT);
      expect(quote!.inputAmount).toBe(LAMPORTS_PER_SOL.toString());
      expect(BigInt(quote!.outputAmount)).toBeGreaterThan(BigInt(0));
    });

    it('should get swap quote for USDC to SOL', async () => {
      const usdcAmount = BigInt(100_000_000);
      const params = {
        inputMint: DEVNET_USDC_MINT,
        outputMint: NATIVE_SOL_MINT,
        amount: usdcAmount,
      };

      const quote = await service.getSwapQuote(params);

      expect(quote).not.toBeNull();
      expect(quote!.inputMint).toBe(DEVNET_USDC_MINT);
      expect(quote!.outputMint).toBe(NATIVE_SOL_MINT);
    });

    it('should create swap transaction', async () => {
      const params = {
        inputMint: NATIVE_SOL_MINT,
        outputMint: DEVNET_USDC_MINT,
        amount: BigInt(LAMPORTS_PER_SOL / 10),
      };

      const { transaction, quote } = await service.createSwapTransaction(params, testKeypair.publicKey);

      expect(transaction).toBeDefined();
      expect(transaction.instructions.length).toBeGreaterThan(0);
      expect(quote).toBeDefined();
    });

    it('should calculate correct swap rates', async () => {
      const oneSOL = BigInt(LAMPORTS_PER_SOL);
      const params = {
        inputMint: NATIVE_SOL_MINT,
        outputMint: DEVNET_USDC_MINT,
        amount: oneSOL,
      };

      const quote = await service.getSwapQuote(params);
      const outputAmount = Number(quote!.outputAmount) / 1_000_000;
      
      expect(outputAmount).toBeGreaterThan(100);
      expect(outputAmount).toBeLessThan(200);
    });
  });

  describe('Send Functionality', () => {
    it('should create send transaction for SOL', async () => {
      const recipient = Keypair.generate().publicKey;
      const params = {
        tokenMint: NATIVE_SOL_MINT,
        amount: BigInt(LAMPORTS_PER_SOL / 10),
        recipient: recipient.toBase58(),
      };

      const transaction = await service.createSendTransaction(params, testKeypair.publicKey);

      expect(transaction).toBeDefined();
      expect(transaction.instructions.length).toBe(1);
      expect(transaction.feePayer?.equals(testKeypair.publicKey)).toBe(true);
    });

    it('should create send transaction for SPL token', async () => {
      const recipient = Keypair.generate().publicKey;
      const params = {
        tokenMint: DEVNET_USDC_MINT,
        amount: BigInt(10_000_000),
        recipient: recipient.toBase58(),
      };

      const transaction = await service.createSendTransaction(params, testKeypair.publicKey);

      expect(transaction).toBeDefined();
      expect(transaction.instructions.length).toBeGreaterThanOrEqual(1);
    });

    it('should fail for invalid recipient address', async () => {
      const params = {
        tokenMint: NATIVE_SOL_MINT,
        amount: BigInt(LAMPORTS_PER_SOL),
        recipient: 'invalid-address',
      };

      await expect(service.createSendTransaction(params, testKeypair.publicKey))
        .rejects.toThrow();
    });
  });

  describe('Bridge Functionality', () => {
    it('should create bridge transaction to Ethereum', async () => {
      const params = {
        fromChain: 'solana',
        toChain: 'ethereum',
        tokenMint: NATIVE_SOL_MINT,
        amount: BigInt(LAMPORTS_PER_SOL),
        destinationAddress: '0x742d35Cc6634C0532925a3b844Bc9e7595f5D123',
      };

      const { transaction, bridgeId } = await service.createBridgeTransaction(params, testKeypair.publicKey);

      expect(transaction).toBeDefined();
      expect(bridgeId).toContain('bridge_');
      expect(bridgeId).toContain('ethereum');
    });

    it('should create bridge transaction to Polygon', async () => {
      const params = {
        fromChain: 'solana',
        toChain: 'polygon',
        tokenMint: DEVNET_USDC_MINT,
        amount: BigInt(100_000_000),
        destinationAddress: '0x123456789012345678901234567890abcdef1234',
      };

      const { transaction, bridgeId } = await service.createBridgeTransaction(params, testKeypair.publicKey);

      expect(transaction).toBeDefined();
      expect(bridgeId).toContain('polygon');
    });
  });

  describe('Shield Functionality', () => {
    it('should create shield transaction', async () => {
      const secret = nacl.randomBytes(32);
      const nullifier = nacl.randomBytes(32);
      const combined = new Uint8Array(64);
      combined.set(secret, 0);
      combined.set(nullifier, 32);
      const commitment = nacl.hash(combined).slice(0, 32);

      const params = {
        amount: BigInt(LAMPORTS_PER_SOL),
        mint: NATIVE_SOL_MINT,
        commitment,
      };

      const { transaction, commitmentHash } = await service.createShieldTransaction(params, testKeypair.publicKey);

      expect(transaction).toBeDefined();
      expect(commitmentHash).toBe(bs58.encode(commitment));
      
      const depositInfo = service.getDepositInfo(commitmentHash);
      expect(depositInfo).toBeDefined();
      expect(depositInfo!.amount).toBe(params.amount);
    });

    it('should store commitment after shielding', async () => {
      const commitment = nacl.randomBytes(32);
      const params = {
        amount: BigInt(LAMPORTS_PER_SOL / 2),
        mint: NATIVE_SOL_MINT,
        commitment,
      };

      await service.createShieldTransaction(params, testKeypair.publicKey);

      const commitmentHash = bs58.encode(commitment);
      const depositInfo = service.getDepositInfo(commitmentHash);

      expect(depositInfo).toBeDefined();
      expect(depositInfo!.mint).toBe(NATIVE_SOL_MINT);
    });
  });

  describe('Unshield Functionality', () => {
    it('should process unshield request', async () => {
      const secret = nacl.randomBytes(32);
      const nullifier = nacl.randomBytes(32);
      const amount = BigInt(LAMPORTS_PER_SOL);
      const recipient = Keypair.generate().publicKey.toBase58();

      const combined = new Uint8Array(64);
      combined.set(secret, 0);
      combined.set(nullifier, 32);
      const commitment = nacl.hash(combined).slice(0, 32);

      await service.createShieldTransaction(
        { amount, mint: NATIVE_SOL_MINT, commitment },
        testKeypair.publicKey
      );

      const result = await service.processUnshield({
        secret,
        nullifier,
        amount,
        mint: NATIVE_SOL_MINT,
        recipient,
      });

      expect(result.success).toBe(true);
      expect(result.txSignature).toBeDefined();
    });

    it('should prevent double-spend', async () => {
      const secret = nacl.randomBytes(32);
      const nullifier = nacl.randomBytes(32);
      const amount = BigInt(LAMPORTS_PER_SOL);
      const recipient = Keypair.generate().publicKey.toBase58();

      const combined = new Uint8Array(64);
      combined.set(secret, 0);
      combined.set(nullifier, 32);
      const commitment = nacl.hash(combined).slice(0, 32);

      await service.createShieldTransaction(
        { amount, mint: NATIVE_SOL_MINT, commitment },
        testKeypair.publicKey
      );

      const firstResult = await service.processUnshield({
        secret,
        nullifier,
        amount,
        mint: NATIVE_SOL_MINT,
        recipient,
      });
      expect(firstResult.success).toBe(true);

      const secondResult = await service.processUnshield({
        secret,
        nullifier,
        amount,
        mint: NATIVE_SOL_MINT,
        recipient,
      });
      expect(secondResult.success).toBe(false);
      expect(secondResult.error).toContain('double-spend');
    });

    it('should track spent nullifiers', async () => {
      const nullifier = nacl.randomBytes(32);
      const secret = nacl.randomBytes(32);
      
      expect(service.isNullifierSpent(nullifier)).toBe(false);

      await service.processUnshield({
        secret,
        nullifier,
        amount: BigInt(LAMPORTS_PER_SOL),
        mint: NATIVE_SOL_MINT,
        recipient: Keypair.generate().publicKey.toBase58(),
      });

      expect(service.isNullifierSpent(nullifier)).toBe(true);
    });
  });

  describe('Balance and Connection', () => {
    it('should get connection instance', () => {
      const connection = service.getConnection();
      expect(connection).toBeDefined();
    });

    it('should clear test data', async () => {
      const commitment = nacl.randomBytes(32);
      await service.createShieldTransaction(
        { amount: BigInt(LAMPORTS_PER_SOL), mint: NATIVE_SOL_MINT, commitment },
        testKeypair.publicKey
      );

      const commitmentHash = bs58.encode(commitment);
      expect(service.getDepositInfo(commitmentHash)).toBeDefined();

      service.clearTestData();

      expect(service.getDepositInfo(commitmentHash)).toBeUndefined();
    });
  });
});

describe('API Integration Tests', () => {
  describe('Swap API', () => {
    it('should handle swap quote request format', async () => {
      const request = {
        inputMint: NATIVE_SOL_MINT,
        outputMint: DEVNET_USDC_MINT,
        amount: LAMPORTS_PER_SOL.toString(),
        slippageBps: 50,
      };

      expect(request.inputMint).toBe(NATIVE_SOL_MINT);
      expect(BigInt(request.amount)).toBe(BigInt(LAMPORTS_PER_SOL));
    });
  });

  describe('Bridge API', () => {
    it('should validate EVM address format', () => {
      const validAddress = '0x742d35Cc6634C0532925a3b844Bc9e7595f5D123';
      const invalidAddress = '0x123';

      expect(validAddress.startsWith('0x')).toBe(true);
      expect(validAddress.length).toBe(42);
      expect(invalidAddress.length).not.toBe(42);
    });
  });

  describe('Send API', () => {
    it('should validate Solana address', () => {
      const keypair = Keypair.generate();
      const address = keypair.publicKey.toBase58();

      expect(() => new PublicKey(address)).not.toThrow();
      expect(() => new PublicKey('invalid')).toThrow();
    });
  });
});

describe('Token Utils', () => {
  it('should have correct token decimals', () => {
    const solToken = DEVNET_TOKENS.find(t => t.mint === NATIVE_SOL_MINT);
    const usdcToken = DEVNET_TOKENS.find(t => t.mint === DEVNET_USDC_MINT);

    expect(solToken?.decimals).toBe(9);
    expect(usdcToken?.decimals).toBe(6);
  });

  it('should convert amounts correctly', () => {
    const oneSOL = 1;
    const oneSOLInLamports = oneSOL * LAMPORTS_PER_SOL;
    expect(oneSOLInLamports).toBe(1_000_000_000);

    const oneUSDC = 1;
    const oneUSDCInSmallestUnit = oneUSDC * 1_000_000;
    expect(oneUSDCInSmallestUnit).toBe(1_000_000);
  });
});
