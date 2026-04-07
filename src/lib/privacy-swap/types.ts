// PrivacySwap SDK Types

export interface PrivacyNote {
  /** Random 32-byte secret */
  secret: Uint8Array;
  /** Random 32-byte nullifier */
  nullifier: Uint8Array;
  /** SHA256(secret || nullifier) */
  commitment: Uint8Array;
  /** Amount in lamports or token smallest unit */
  amount: bigint;
  /** Token mint address */
  mint: string;
  /** Base58 encoded note for storage */
  noteString: string;
}

export interface CommitmentAccount {
  /** PDA address of the commitment */
  address: string;
  /** Commitment hash stored on-chain */
  commitment: Uint8Array;
  /** Amount deposited */
  amount: bigint;
  /** Token mint */
  mint: string;
  /** Whether it has been spent */
  spent: boolean;
}

export interface DepositParams {
  /** Amount to deposit */
  amount: bigint;
  /** Token mint address (use native SOL address for SOL) */
  mint: string;
  /** The generated privacy note */
  note: PrivacyNote;
}

export interface WithdrawParams {
  /** The privacy note containing secret and nullifier */
  note: PrivacyNote;
  /** Recipient wallet address */
  recipient: string;
}

export interface TransactionLog {
  id: string;
  type: 'deposit' | 'withdraw' | 'note_created' | 'error' | 'info';
  message: string;
  timestamp: Date;
  txSignature?: string;
  amount?: string;
  status: 'pending' | 'success' | 'error';
}

export interface PoolState {
  /** Total value locked in the pool */
  tvl: bigint;
  /** Number of deposits */
  depositCount: number;
  /** Number of withdrawals */
  withdrawCount: number;
}

// Program constants
// NOTE: Replace with your actual deployed program ID after running `anchor deploy`
// Using Token Program as placeholder since it's a valid base58 public key
export const PRIVACY_POOL_PROGRAM_ID = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
export const DEVNET_RPC_URL = 'https://api.devnet.solana.com';
export const NATIVE_SOL_MINT = 'So11111111111111111111111111111111111111112';

// Devnet token mint addresses
export const DEVNET_USDC_MINT = '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU';
export const DEVNET_USDT_MINT = 'Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr';

// Token info interface
export interface TokenInfo {
  symbol: string;
  name: string;
  mint: string;
  decimals: number;
  icon: string;
}

// Supported devnet tokens
export const DEVNET_TOKENS: TokenInfo[] = [
  {
    symbol: 'SOL',
    name: 'Solana',
    mint: NATIVE_SOL_MINT,
    decimals: 9,
    icon: 'https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/test-clones/94cc788c-c600-44bf-bf19-9740a487391c-3000-0fa3aa7b-dd47-4f8b-8e8a-51ab34c3b8af-orchids-page/assets/svgs/1763033127445-1hnassfp5x7-4.svg'
  },
  {
    symbol: 'USDC',
    name: 'USD Coin',
    mint: DEVNET_USDC_MINT,
    decimals: 6,
    icon: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/logo.png'
  },
  {
    symbol: 'USDT',
    name: 'Tether USD',
    mint: DEVNET_USDT_MINT,
    decimals: 6,
    icon: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB/logo.svg'
  }
];

export const PRIVATE_DEVNET_TOKENS: TokenInfo[] = DEVNET_TOKENS; // Include SOL, USDC, USDT

// PDA Seeds
export const ESCROW_SEED = 'escrow';
export const COMMITMENT_SEED = 'commitment';
export const NULLIFIER_SEED = 'nullifier';
