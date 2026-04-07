// PrivacySwap SDK Entry Point - Updated

export * from './types';
export * from './sdk';
export * from './devnet-service';

// Re-export commonly used items
export { PrivacySwapSDK, privacySwapSDK } from './sdk';
export { DevnetService, devnetService } from './devnet-service';
export type { 
  PrivacyNote, 
  DepositParams, 
  WithdrawParams, 
  TransactionLog,
  PoolState,
  TokenInfo
} from './types';

export type {
  SwapParams,
  SwapQuote,
  BridgeParams,
  SendParams,
  ShieldParams,
  UnshieldParams
} from './devnet-service';

export {
  DEVNET_TOKENS,
  DEVNET_USDC_MINT,
  DEVNET_USDT_MINT,
  NATIVE_SOL_MINT
} from './types';