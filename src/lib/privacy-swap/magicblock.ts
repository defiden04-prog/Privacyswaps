import { Transaction, VersionedTransaction } from '@solana/web3.js';
import { DEVNET_TOKENS, NATIVE_SOL_MINT } from '@/lib/privacy-swap/types';

export const MAGICBLOCK_API_BASE_URL = 'https://api.docs.magicblock.app';
export const MAGICBLOCK_NEW_API_BASE_URL = 'https://payments.magicblock.app';
export const MAGICBLOCK_DEVNET_RPC_URL = 'https://api.devnet.solana.com';
export const MAGICBLOCK_DEVNET_ROUTER_URL = 'https://devnet-router.magicblock.app';

export interface MagicBlockTransactionResponse {
  transaction?: string;
  transactionBase64?: string;
  message?: string;
  sendTo?: string;
}

export interface MagicBlockTransactionStep {
  label: string;
  transaction: string;
}

const PRIVATE_TOKEN_INFO = new Map(
  DEVNET_TOKENS.map((token) => [token.mint, token])
);

export function getPrivateTokenInfo(mint: string) {
  return PRIVATE_TOKEN_INFO.get(mint);
}

export function normalizePrivateTokenAmount(amount: bigint, mint: string): number {
  const token = getPrivateTokenInfo(mint);
  if (!token) {
    throw new Error('Private transfers currently support devnet USDC and USDT only.');
  }

  const divisor = BigInt(10) ** BigInt(token.decimals);
  if (amount % divisor !== BigInt(0)) {
    throw new Error(`Private ${token.symbol} transfers currently support whole ${token.symbol} amounts only.`);
  }

  const normalized = amount / divisor;
  if (normalized > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error('Amount is too large for the current integration');
  }

  return Number(normalized);
}

function decodeBase64(base64: string): Uint8Array {
  if (typeof window === 'undefined') {
    return Uint8Array.from(Buffer.from(base64, 'base64'));
  }

  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function deserializeMagicBlockTransaction(serialized: string): Transaction | VersionedTransaction {
  const bytes = decodeBase64(serialized);

  try {
    return VersionedTransaction.deserialize(bytes);
  } catch {
    return Transaction.from(bytes);
  }
}
