# PrivacySwap Devnet Implementation

## Overview
All 5 core features (Swap, Bridge, Send, Shield, Unshield) are now live on Solana devnet.

## API Endpoints

### Swap API
- **GET** `/api/privacy-swap/swap` - Get supported tokens and status
- **POST** `/api/privacy-swap/swap` - Get swap quote
  ```json
  {
    "inputMint": "So11111111111111111111111111111111111111112",
    "outputMint": "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU",
    "amount": "1000000000",
    "slippageBps": 50
  }
  ```

### Bridge API
- **GET** `/api/privacy-swap/bridge` - Get supported chains and status
- **POST** `/api/privacy-swap/bridge` - Initiate bridge
  ```json
  {
    "fromChain": "solana",
    "toChain": "ethereum",
    "tokenMint": "So11111111111111111111111111111111111111112",
    "amount": "1000000000",
    "sourceAddress": "<solana-address>",
    "destinationAddress": "0x..."
  }
  ```

### Send API
- **GET** `/api/privacy-swap/send` - Get supported tokens and status
- **POST** `/api/privacy-swap/send` - Record send transaction
  ```json
  {
    "tokenMint": "So11111111111111111111111111111111111111112",
    "amount": "100000000",
    "sender": "<solana-address>",
    "recipient": "<solana-address>"
  }
  ```

### Shield (Deposit) API
- **GET** `/api/privacy-swap/deposit` - Get service status
- **POST** `/api/privacy-swap/deposit` - Record shielded deposit
  ```json
  {
    "commitment": "<base58-commitment>",
    "amount": "1000000000",
    "mint": "So11111111111111111111111111111111111111112",
    "userPublicKey": "<solana-address>"
  }
  ```

### Unshield (Withdraw) API
- **GET** `/api/privacy-swap/withdraw` - Get relayer status
- **POST** `/api/privacy-swap/withdraw` - Process withdrawal
  ```json
  {
    "notePreimage": "<base58-secret+nullifier>",
    "amount": "1000000000",
    "recipient": "<solana-address>"
  }
  ```

## Supported Tokens (Devnet)
| Token | Mint Address | Decimals |
|-------|-------------|----------|
| SOL | So11111111111111111111111111111111111111112 | 9 |
| USDC | 4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU | 6 |
| USDT | Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr | 6 |

## Supported Bridge Chains
- Ethereum (ETH)
- BNB Chain (BSC)
- Polygon
- Arbitrum

## SDK Usage
```typescript
import { devnetService, PrivacySwapSDK } from '@/lib/privacy-swap';

// Get swap quote
const quote = await devnetService.getSwapQuote({
  inputMint: NATIVE_SOL_MINT,
  outputMint: DEVNET_USDC_MINT,
  amount: BigInt(1_000_000_000),
});

// Create send transaction
const tx = await devnetService.createSendTransaction(
  { tokenMint: NATIVE_SOL_MINT, amount: BigInt(100_000_000), recipient: '...' },
  publicKey
);

// Shield funds
const { transaction, commitmentHash } = await devnetService.createShieldTransaction(
  { amount: BigInt(1_000_000_000), mint: NATIVE_SOL_MINT, commitment },
  publicKey
);

// Unshield funds
const result = await devnetService.processUnshield({
  secret, nullifier, amount, mint: NATIVE_SOL_MINT, recipient: '...'
});
```

## Test Commands
```bash
# Run all tests
npm test

# Run devnet service tests
npx jest src/lib/privacy-swap/__tests__/devnet-service.test.ts
```

## Features
- Double-spend protection via nullifier tracking
- Privacy notes with commitment-nullifier scheme
- Jupiter-style swap quotes (simulated for devnet)
- Cross-chain bridge support
- Real-time transaction status tracking
