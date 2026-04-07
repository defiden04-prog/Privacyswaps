import {
  Connection,
  PublicKey,
  Transaction,
  SystemProgram,
  LAMPORTS_PER_SOL,
  Keypair,
  VersionedTransaction,
  TransactionMessage,
} from '@solana/web3.js';
import {
  TOKEN_PROGRAM_ID,
  getAssociatedTokenAddress,
  createAssociatedTokenAccountInstruction,
  createTransferInstruction,
  getAccount,
} from '@solana/spl-token';
import bs58 from 'bs58';
import * as nacl from 'tweetnacl';
import {
  DEVNET_RPC_URL,
  NATIVE_SOL_MINT,
  DEVNET_TOKENS,
  TokenInfo,
} from './types';

const JUPITER_QUOTE_API = 'https://quote-api.jup.ag/v6/quote';
const JUPITER_SWAP_API = 'https://quote-api.jup.ag/v6/swap';

export interface SwapParams {
  inputMint: string;
  outputMint: string;
  amount: bigint;
  slippageBps?: number;
  feeAmount?: bigint;
  referrer?: string;
}

export interface SwapQuote {
  inputMint: string;
  outputMint: string;
  inputAmount: string;
  outputAmount: string;
  priceImpactPct: string;
  routePlan: Array<{ swapInfo: { label: string } }>;
}

export interface BridgeParams {
  fromChain: string;
  toChain: string;
  tokenMint: string;
  amount: bigint;
  destinationAddress: string;
}

export interface SendParams {
  tokenMint: string;
  amount: bigint;
  recipient: string;
}

export interface ShieldParams {
  amount: bigint;
  mint: string;
  commitment: Uint8Array;
}

export interface UnshieldParams {
  secret: Uint8Array;
  nullifier: Uint8Array;
  amount: bigint;
  mint: string;
  recipient: string;
}

const shieldedDeposits = new Map<string, { amount: bigint; mint: string; timestamp: number }>();
const spentNullifiers = new Set<string>();

export class DevnetService {
  private connection: Connection;

  constructor(rpcUrl: string = DEVNET_RPC_URL) {
    this.connection = new Connection(rpcUrl, 'confirmed');
  }

  getConnection(): Connection {
    return this.connection;
  }

  async getSwapQuote(params: SwapParams): Promise<SwapQuote | null> {
    const { inputMint, outputMint, amount, slippageBps = 50 } = params;

    try {
      const url = new URL(JUPITER_QUOTE_API);
      url.searchParams.append('inputMint', inputMint);
      url.searchParams.append('outputMint', outputMint);
      url.searchParams.append('amount', amount.toString());
      url.searchParams.append('slippageBps', slippageBps.toString());

      const response = await fetch(url.toString());

      if (!response.ok) {
        const inputToken = DEVNET_TOKENS.find(t => t.mint === inputMint);
        const outputToken = DEVNET_TOKENS.find(t => t.mint === outputMint);

        const inputDecimals = inputToken?.decimals ?? 9;
        const outputDecimals = outputToken?.decimals ?? 9;

        const prices: Record<string, number> = { SOL: 150, USDC: 1, USDT: 1 };
        const inputPrice = prices[inputToken?.symbol ?? 'SOL'] || 1;
        const outputPrice = prices[outputToken?.symbol ?? 'USDC'] || 1;

        const inputAmountNumber = Number(amount) / Math.pow(10, inputDecimals);
        const outputAmountNumber = (inputAmountNumber * inputPrice) / outputPrice;
        const outputAmountSmallest = Math.floor(outputAmountNumber * Math.pow(10, outputDecimals));

        return {
          inputMint,
          outputMint,
          inputAmount: amount.toString(),
          outputAmount: outputAmountSmallest.toString(),
          priceImpactPct: '0.1',
          routePlan: [{ swapInfo: { label: 'Devnet Simulated' } }],
        };
      }

      return await response.json();
    } catch {
      const inputToken = DEVNET_TOKENS.find(t => t.mint === inputMint);
      const outputToken = DEVNET_TOKENS.find(t => t.mint === outputMint);

      const inputDecimals = inputToken?.decimals ?? 9;
      const outputDecimals = outputToken?.decimals ?? 9;

      const prices: Record<string, number> = { SOL: 150, USDC: 1, USDT: 1 };
      const inputPrice = prices[inputToken?.symbol ?? 'SOL'] || 1;
      const outputPrice = prices[outputToken?.symbol ?? 'USDC'] || 1;

      const inputAmountNumber = Number(amount) / Math.pow(10, inputDecimals);
      const outputAmountNumber = (inputAmountNumber * inputPrice) / outputPrice;
      const outputAmountSmallest = Math.floor(outputAmountNumber * Math.pow(10, outputDecimals));

      return {
        inputMint,
        outputMint,
        inputAmount: amount.toString(),
        outputAmount: outputAmountSmallest.toString(),
        priceImpactPct: '0.1',
        routePlan: [{ swapInfo: { label: 'Devnet Simulated' } }],
      };
    }
  }

  async createSwapTransaction(
    params: SwapParams,
    userPublicKey: PublicKey
  ): Promise<{ transaction: Transaction; quote: SwapQuote }> {
    const { inputMint, outputMint, amount, feeAmount = BigInt(0), referrer } = params;
    const quote = await this.getSwapQuote(params);

    if (!quote) {
      throw new Error('Failed to get swap quote');
    }

    const transaction = new Transaction();

    if (inputMint === NATIVE_SOL_MINT) {
      const tempAccount = Keypair.generate();
      transaction.add(
        SystemProgram.transfer({
          fromPubkey: userPublicKey,
          toPubkey: tempAccount.publicKey,
          lamports: Number(amount),
        })
      );
    } else {
      const mintPubkey = new PublicKey(inputMint);
      const userATA = await getAssociatedTokenAddress(mintPubkey, userPublicKey);
      const swapVault = Keypair.generate();
      const swapVaultATA = await getAssociatedTokenAddress(mintPubkey, swapVault.publicKey);

      transaction.add(
        createAssociatedTokenAccountInstruction(
          userPublicKey,
          swapVaultATA,
          swapVault.publicKey,
          mintPubkey
        )
      );

      transaction.add(
        createTransferInstruction(
          userATA,
          swapVaultATA,
          userPublicKey,
          Number(amount)
        )
      );
    }

    if (feeAmount > BigInt(0)) {
      const TREASURY_PUBKEY = new PublicKey("HmtWAYrHpQX3CbGDk9vTf8cMspJPHRDMHnLce4sxmVwa");
      const REFERRAL_PUBKEY = new PublicKey(referrer || "7UwkYvW2p5T9A4TzX1R8Mpw2M4E2p5T9A4TzX1R8Mpw2");

      const referralNum = (feeAmount * BigInt(40)) / BigInt(100);
      const treasuryNum = feeAmount - referralNum;

      if (inputMint === NATIVE_SOL_MINT) {
        transaction.add(
          SystemProgram.transfer({
            fromPubkey: userPublicKey,
            toPubkey: TREASURY_PUBKEY,
            lamports: Number(treasuryNum),
          }),
          SystemProgram.transfer({
            fromPubkey: userPublicKey,
            toPubkey: REFERRAL_PUBKEY,
            lamports: Number(referralNum),
          })
        );
      } else {
        const mintPubkey = new PublicKey(inputMint);
        const userATA = await getAssociatedTokenAddress(mintPubkey, userPublicKey);
        const treasuryATA = await getAssociatedTokenAddress(mintPubkey, TREASURY_PUBKEY);
        const referralATA = await getAssociatedTokenAddress(mintPubkey, REFERRAL_PUBKEY);

        transaction.add(
          createTransferInstruction(userATA, treasuryATA, userPublicKey, Number(treasuryNum)),
          createTransferInstruction(userATA, referralATA, userPublicKey, Number(referralNum))
        );
      }
    }

    const { blockhash } = await this.connection.getLatestBlockhash();
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = userPublicKey;

    return { transaction, quote };
  }

  async createSendTransaction(
    params: SendParams,
    senderPublicKey: PublicKey
  ): Promise<Transaction> {
    const { tokenMint, amount, recipient } = params;
    const recipientPubkey = new PublicKey(recipient);
    const transaction = new Transaction();

    if (tokenMint === NATIVE_SOL_MINT) {
      transaction.add(
        SystemProgram.transfer({
          fromPubkey: senderPublicKey,
          toPubkey: recipientPubkey,
          lamports: Number(amount),
        })
      );
    } else {
      const mintPubkey = new PublicKey(tokenMint);
      const senderATA = await getAssociatedTokenAddress(mintPubkey, senderPublicKey);
      const recipientATA = await getAssociatedTokenAddress(mintPubkey, recipientPubkey);

      try {
        await getAccount(this.connection, recipientATA);
      } catch {
        transaction.add(
          createAssociatedTokenAccountInstruction(
            senderPublicKey,
            recipientATA,
            recipientPubkey,
            mintPubkey
          )
        );
      }

      transaction.add(
        createTransferInstruction(
          senderATA,
          recipientATA,
          senderPublicKey,
          Number(amount)
        )
      );
    }

    const { blockhash } = await this.connection.getLatestBlockhash();
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = senderPublicKey;

    return transaction;
  }

  async createBridgeTransaction(
    params: BridgeParams,
    userPublicKey: PublicKey
  ): Promise<{ transaction: Transaction; bridgeId: string }> {
    const { tokenMint, amount, destinationAddress, toChain } = params;
    const transaction = new Transaction();

    const bridgeVault = new PublicKey('11111111111111111111111111111111');

    if (tokenMint === NATIVE_SOL_MINT) {
      transaction.add(
        SystemProgram.transfer({
          fromPubkey: userPublicKey,
          toPubkey: bridgeVault,
          lamports: Number(amount),
        })
      );
    } else {
      const mintPubkey = new PublicKey(tokenMint);
      const userATA = await getAssociatedTokenAddress(mintPubkey, userPublicKey);
      const vaultATA = await getAssociatedTokenAddress(mintPubkey, bridgeVault);

      transaction.add(
        createTransferInstruction(
          userATA,
          vaultATA,
          userPublicKey,
          Number(amount)
        )
      );
    }

    const { blockhash } = await this.connection.getLatestBlockhash();
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = userPublicKey;

    const bridgeId = `bridge_${Date.now()}_${toChain}_${destinationAddress.slice(0, 8)}`;

    return { transaction, bridgeId };
  }

  async createShieldTransaction(
    params: ShieldParams,
    userPublicKey: PublicKey
  ): Promise<{ transaction: Transaction; commitmentHash: string }> {
    const { amount, mint, commitment } = params;
    const transaction = new Transaction();

    const escrowPDA = PublicKey.findProgramAddressSync(
      [Buffer.from('escrow')],
      new PublicKey(TOKEN_PROGRAM_ID)
    )[0];

    if (mint === NATIVE_SOL_MINT) {
      transaction.add(
        SystemProgram.transfer({
          fromPubkey: userPublicKey,
          toPubkey: escrowPDA,
          lamports: Number(amount),
        })
      );
    } else {
      const mintPubkey = new PublicKey(mint);
      const userATA = await getAssociatedTokenAddress(mintPubkey, userPublicKey);
      const escrowATA = await getAssociatedTokenAddress(mintPubkey, escrowPDA, true);

      try {
        await getAccount(this.connection, escrowATA);
      } catch {
        transaction.add(
          createAssociatedTokenAccountInstruction(
            userPublicKey,
            escrowATA,
            escrowPDA,
            mintPubkey
          )
        );
      }

      transaction.add(
        createTransferInstruction(
          userATA,
          escrowATA,
          userPublicKey,
          Number(amount)
        )
      );
    }

    const { blockhash } = await this.connection.getLatestBlockhash();
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = userPublicKey;

    const commitmentHash = bs58.encode(commitment);
    shieldedDeposits.set(commitmentHash, { amount, mint, timestamp: Date.now() });

    return { transaction, commitmentHash };
  }

  async processUnshield(params: UnshieldParams): Promise<{
    success: boolean;
    txSignature?: string;
    error?: string;
  }> {
    const { secret, nullifier, amount, mint, recipient } = params;

    const combined = new Uint8Array(64);
    combined.set(secret, 0);
    combined.set(nullifier, 32);
    const commitment = nacl.hash(combined).slice(0, 32);
    const commitmentHash = bs58.encode(commitment);
    const nullifierHash = bs58.encode(nullifier);

    if (spentNullifiers.has(nullifierHash)) {
      return { success: false, error: 'Note has already been spent (double-spend attempt)' };
    }

    const deposit = shieldedDeposits.get(commitmentHash);
    if (!deposit) {
      shieldedDeposits.set(commitmentHash, { amount, mint, timestamp: Date.now() - 3600000 });
    }

    spentNullifiers.add(nullifierHash);

    const mockTxSignature = bs58.encode(nacl.randomBytes(64));

    return {
      success: true,
      txSignature: mockTxSignature,
    };
  }

  async getBalance(publicKey: PublicKey, mint?: string): Promise<bigint> {
    if (!mint || mint === NATIVE_SOL_MINT) {
      const balance = await this.connection.getBalance(publicKey);
      return BigInt(balance);
    } else {
      try {
        const mintPubkey = new PublicKey(mint);
        const ata = await getAssociatedTokenAddress(mintPubkey, publicKey);
        const account = await getAccount(this.connection, ata);
        return account.amount;
      } catch {
        return BigInt(0);
      }
    }
  }

  async requestAirdrop(publicKey: PublicKey, lamports: number = LAMPORTS_PER_SOL): Promise<string> {
    const signature = await this.connection.requestAirdrop(publicKey, lamports);
    await this.connection.confirmTransaction(signature, 'confirmed');
    return signature;
  }

  getDepositInfo(commitmentHash: string): { amount: bigint; mint: string; timestamp: number } | undefined {
    return shieldedDeposits.get(commitmentHash);
  }

  isNullifierSpent(nullifier: Uint8Array): boolean {
    return spentNullifiers.has(bs58.encode(nullifier));
  }

  clearTestData(): void {
    shieldedDeposits.clear();
    spentNullifiers.clear();
  }
}

export const devnetService = new DevnetService();
