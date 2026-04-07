"use client";

import { 
  Connection, 
  PublicKey, 
  Transaction, 
  SystemProgram,
  LAMPORTS_PER_SOL,
  Keypair
} from '@solana/web3.js';
import { 
  TOKEN_PROGRAM_ID,
  getAssociatedTokenAddress,
  createAssociatedTokenAccountInstruction,
  createTransferInstruction
} from '@solana/spl-token';
import * as nacl from 'tweetnacl';
import bs58 from 'bs58';
import { 
  PrivacyNote, 
  DepositParams, 
  WithdrawParams,
  DEVNET_RPC_URL,
  NATIVE_SOL_MINT,
  ESCROW_SEED,
  COMMITMENT_SEED,
  DEVNET_TOKENS,
  TokenInfo
} from './types';

const PROGRAM_ID = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';

export class PrivacySwapSDK {
  private connection: Connection;
  private programId: PublicKey;

  constructor(rpcUrl: string = DEVNET_RPC_URL) {
    this.connection = new Connection(rpcUrl, 'confirmed');
    this.programId = new PublicKey(PROGRAM_ID);
  }

  /**
   * Get token info by mint address
   */
  getTokenInfo(mint: string): TokenInfo | undefined {
    return DEVNET_TOKENS.find(t => t.mint === mint);
  }

  /**
   * Get token decimals
   */
  getTokenDecimals(mint: string): number {
    const token = this.getTokenInfo(mint);
    return token?.decimals ?? 9;
  }

  /**
   * Convert amount to smallest unit based on token decimals
   */
  toSmallestUnit(amount: number, mint: string): bigint {
    const decimals = this.getTokenDecimals(mint);
    return BigInt(Math.floor(amount * Math.pow(10, decimals)));
  }

  /**
   * Convert from smallest unit to display amount
   */
  fromSmallestUnit(amount: bigint, mint: string): number {
    const decimals = this.getTokenDecimals(mint);
    return Number(amount) / Math.pow(10, decimals);
  }

  /**
   * Generate a new privacy note with random secret and nullifier
   */
  generateNote(amount: bigint, mint: string = NATIVE_SOL_MINT): PrivacyNote {
    // Generate random 32-byte secret and nullifier
    const secret = nacl.randomBytes(32);
    const nullifier = nacl.randomBytes(32);
    
    // Compute commitment = SHA256(secret || nullifier)
    const commitment = this.computeCommitment(secret, nullifier);
    
    // Encode the note as a base58 string for storage
    const noteData = new Uint8Array(64 + 8 + 44); // secret + nullifier + amount (8 bytes) + mint (up to 44 chars)
    noteData.set(secret, 0);
    noteData.set(nullifier, 32);
    
    // Encode amount as 8 bytes (big-endian)
    const amountBytes = new Uint8Array(8);
    let tempAmount = amount;
    for (let i = 7; i >= 0; i--) {
      amountBytes[i] = Number(tempAmount & BigInt(0xff));
      tempAmount = tempAmount >> BigInt(8);
    }
    noteData.set(amountBytes, 64);
    
    // Add mint address bytes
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

  /**
   * Compute commitment hash from secret and nullifier
   * Uses SHA-256 hash: commitment = SHA256(secret || nullifier)
   */
  computeCommitment(secret: Uint8Array, nullifier: Uint8Array): Uint8Array {
    const combined = new Uint8Array(64);
    combined.set(secret, 0);
    combined.set(nullifier, 32);
    
    // Use SubtleCrypto for SHA-256 (browser compatible)
    // For synchronous operation, we use nacl hash instead
    return nacl.hash(combined).slice(0, 32);
  }

  /**
   * Parse a note string back into a PrivacyNote object
   */
  parseNote(noteString: string): PrivacyNote {
    const noteData = bs58.decode(noteString);
    
    const secret = noteData.slice(0, 32);
    const nullifier = noteData.slice(32, 64);
    const amountBytes = noteData.slice(64, 72);
    const mintBytes = noteData.slice(72);
    
    // Decode amount from 8 bytes (big-endian)
    let amount = BigInt(0);
    for (let i = 0; i < 8; i++) {
      amount = (amount << BigInt(8)) | BigInt(amountBytes[i]);
    }
    
    const mint = new TextDecoder().decode(mintBytes);
    const commitment = this.computeCommitment(secret, nullifier);

    return {
      secret,
      nullifier,
      commitment,
      amount,
      mint,
      noteString
    };
  }

  /**
   * Derive the escrow PDA address
   */
  async getEscrowPDA(): Promise<[PublicKey, number]> {
    return PublicKey.findProgramAddressSync(
      [Buffer.from(ESCROW_SEED)],
      this.programId
    );
  }

  /**
   * Derive the commitment PDA address for a given commitment hash
   */
  async getCommitmentPDA(commitment: Uint8Array): Promise<[PublicKey, number]> {
    return PublicKey.findProgramAddressSync(
      [Buffer.from(COMMITMENT_SEED), commitment],
      this.programId
    );
  }

  /**
   * Create deposit transaction (for demonstration - actual program call)
   * In production, this would call the Anchor program's deposit instruction
   */
  async createDepositTransaction(
    params: DepositParams,
    payerPublicKey: PublicKey
  ): Promise<Transaction> {
    const { amount, mint, note } = params;
    const transaction = new Transaction();
    
    const [escrowPDA] = await this.getEscrowPDA();
    
    if (mint === NATIVE_SOL_MINT) {
      // For native SOL, transfer to escrow PDA
      transaction.add(
        SystemProgram.transfer({
          fromPubkey: payerPublicKey,
          toPubkey: escrowPDA,
          lamports: Number(amount)
        })
      );
    } else {
      // For SPL tokens, transfer to escrow token account
      const mintPubkey = new PublicKey(mint);
      const payerATA = await getAssociatedTokenAddress(mintPubkey, payerPublicKey);
      const escrowATA = await getAssociatedTokenAddress(mintPubkey, escrowPDA, true);
      
      // Create escrow ATA if needed
      const escrowATAInfo = await this.connection.getAccountInfo(escrowATA);
      if (!escrowATAInfo) {
        transaction.add(
          createAssociatedTokenAccountInstruction(
            payerPublicKey,
            escrowATA,
            escrowPDA,
            mintPubkey
          )
        );
      }
      
      // Transfer tokens
      transaction.add(
        createTransferInstruction(
          payerATA,
          escrowATA,
          payerPublicKey,
          Number(amount)
        )
      );
    }

    // Get recent blockhash
    const { blockhash } = await this.connection.getLatestBlockhash();
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = payerPublicKey;

    return transaction;
  }

  /**
   * Request withdrawal through relayer API
   */
  async requestWithdraw(params: WithdrawParams): Promise<{ success: boolean; txSignature?: string; error?: string }> {
    const { note, recipient } = params;
    
    try {
      const response = await fetch('/api/privacy-swap/withdraw', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          notePreimage: bs58.encode(new Uint8Array([...note.secret, ...note.nullifier])),
          amount: note.amount.toString(),
          recipient,
          mint: note.mint
        })
      });

      const data = await response.json();
      
      if (!response.ok) {
        return { success: false, error: data.error || 'Withdrawal failed' };
      }

      return { success: true, txSignature: data.txSignature };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  /**
   * Get commitment hash as hex string (for display)
   */
  commitmentToHex(commitment: Uint8Array): string {
    return Array.from(commitment)
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }

  /**
   * Get commitment hash as base58 string (for display)
   */
  commitmentToBase58(commitment: Uint8Array): string {
    return bs58.encode(commitment);
  }

  /**
   * Convert lamports to SOL
   */
  lamportsToSol(lamports: bigint): number {
    return Number(lamports) / LAMPORTS_PER_SOL;
  }

  /**
   * Convert SOL to lamports
   */
  solToLamports(sol: number): bigint {
    return BigInt(Math.floor(sol * LAMPORTS_PER_SOL));
  }

  /**
   * Format amount for display based on token
   */
  formatAmount(amount: bigint, mint: string): string {
    const token = this.getTokenInfo(mint);
    const displayAmount = this.fromSmallestUnit(amount, mint);
    return `${displayAmount.toFixed(token?.decimals === 6 ? 2 : 4)} ${token?.symbol || 'TOKEN'}`;
  }

  /**
   * Get connection instance
   */
  getConnection(): Connection {
    return this.connection;
  }

  /**
   * Check if commitment exists on-chain (mock for demo)
   */
  async checkCommitmentExists(commitment: Uint8Array): Promise<boolean> {
    try {
      const [commitmentPDA] = await this.getCommitmentPDA(commitment);
      const accountInfo = await this.connection.getAccountInfo(commitmentPDA);
      return accountInfo !== null;
    } catch {
      return false;
    }
  }
}

// Export singleton instance
export const privacySwapSDK = new PrivacySwapSDK();