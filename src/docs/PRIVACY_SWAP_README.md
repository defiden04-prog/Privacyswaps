# PrivacySwap MVP - Solana Devnet

A privacy-preserving token swap protocol built on Solana Devnet. This MVP demonstrates commitment-based shielding and nullifier-based unshielding for private token transfers.

## 🚨 Project Summary

PrivacySwap MVP demonstrates:
- **Commitment-based shielding** (deposit → commitment PDA)
- **Nullifier-based unshielding** (withdraw)
- **Escrow PDA token account**
- **Client-side note generation**
- **Devnet deployment ready**
- **Simple Next.js UI**

> ⚠️ **Note**: This MVP does NOT implement full Zcash proofs. Instead, reveal-preimage withdrawals are used as acceptable placeholders.

## 📦 Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Frontend (Next.js)                       │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │   Wallet    │  │   Privacy   │  │      Log Panel          │  │
│  │   Connect   │  │   Swap UI   │  │   (Transaction History) │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Client SDK (TypeScript)                     │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │ generateNote│  │ computeHash │  │   deposit/withdraw      │  │
│  │    ()       │  │     ()      │  │      functions          │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────┴───────────────┐
              ▼                               ▼
┌─────────────────────────┐     ┌─────────────────────────┐
│    Solana Program       │     │    Relayer Service      │
│    (privacy_pool)       │     │    (API Routes)         │
│  ┌─────────────────┐    │     │  ┌─────────────────┐    │
│  │    deposit()    │    │     │  │  POST /withdraw │    │
│  │    withdraw()   │    │     │  │  (processes     │    │
│  │    Escrow PDA   │    │     │  │   withdrawals)  │    │
│  │  Commitment PDA │    │     │  └─────────────────┘    │
│  └─────────────────┘    │     └─────────────────────────┘
└─────────────────────────┘
```

## 🔐 Cryptographic Flow

### Shielding (Deposit)
```
1. User generates random: secret (32 bytes), nullifier (32 bytes)
2. Compute commitment = SHA256(secret || nullifier)
3. Create privacy note = Base58(secret || nullifier || amount || mint)
4. Submit deposit transaction with commitment hash
5. Tokens transferred to Escrow PDA
6. Commitment stored in Commitment PDA
```

### Unshielding (Withdraw)
```
1. User provides note_preimage (secret || nullifier)
2. Relayer recomputes commitment = SHA256(note_preimage)
3. Verify commitment exists and not spent
4. Mark nullifier as spent (double-spend protection)
5. Transfer tokens from Escrow PDA to recipient
6. Recipient receives tokens privately
```

## 📁 File Structure

```
src/
├── lib/privacy-swap/
│   ├── types.ts          # TypeScript interfaces and constants
│   ├── sdk.ts            # Client SDK with crypto functions
│   └── index.ts          # SDK entry point
├── app/api/privacy-swap/
│   ├── deposit/route.ts  # Deposit API endpoint
│   └── withdraw/route.ts # Withdraw API endpoint (Relayer)
├── components/
│   ├── providers/
│   │   └── wallet-provider.tsx  # Solana wallet adapter setup
│   └── sections/
│       ├── header-navigation.tsx     # Wallet connect UI
│       ├── privacy-swap-interface.tsx # Main swap interface
│       └── log-panel.tsx             # Transaction log
└── docs/
    ├── PRIVACY_SWAP_README.md        # This file
    └── anchor-program/               # Solana program code
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ / Bun
- Solana CLI tools (optional, for program deployment)
- Phantom or Solflare wallet

### Installation

```bash
# Install dependencies
npm install
# or
bun install

# Run development server
npm run dev
# or
bun dev
```

### Usage

1. **Connect Wallet**: Click "Connect Wallet" button and select Phantom or Solflare
2. **Shield Tokens**: 
   - Enter amount in SOL
   - Click "Generate Privacy Note"
   - **SAVE YOUR NOTE** (you need it to withdraw!)
   - Click "Shield Tokens" to deposit
3. **Unshield Tokens**:
   - Switch to "Unshield" tab
   - Paste your privacy note
   - Enter recipient address
   - Click "Unshield to Recipient"

## 🔧 API Endpoints

### POST /api/privacy-swap/deposit
Register a new deposit commitment.

```typescript
// Request
{
  commitment: string;      // Base58 commitment hash
  amount: string;          // Amount in lamports
  mint: string;            // Token mint address
  userPublicKey: string;   // Depositor's wallet
}

// Response
{
  success: true,
  data: {
    commitment: string,
    amount: string,
    depositId: string,
    status: 'pending_confirmation'
  }
}
```

### POST /api/privacy-swap/withdraw
Process a withdrawal via relayer.

```typescript
// Request
{
  notePreimage: string;    // Base58(secret || nullifier)
  amount: string;          // Amount in lamports
  recipient: string;       // Recipient wallet address
  mint?: string;           // Token mint (optional)
}

// Response
{
  success: true,
  data: {
    txSignature: string,
    commitment: string,
    nullifier: string,
    withdrawalId: string,
    status: 'completed'
  }
}
```

## 🔗 SDK Reference

### PrivacySwapSDK

```typescript
import { PrivacySwapSDK } from '@/lib/privacy-swap';

const sdk = new PrivacySwapSDK();

// Generate a new privacy note
const note = sdk.generateNote(
  BigInt(1000000000), // 1 SOL in lamports
  'So11111111111111111111111111111111111111112' // SOL mint
);

// Parse an existing note
const parsedNote = sdk.parseNote(noteString);

// Get commitment as Base58
const commitmentB58 = sdk.commitmentToBase58(note.commitment);

// Create deposit transaction
const tx = await sdk.createDepositTransaction(
  { amount: note.amount, mint: note.mint, note },
  walletPublicKey
);

// Request withdrawal through relayer
const result = await sdk.requestWithdraw({
  note: parsedNote,
  recipient: 'RecipientWalletAddress...'
});
```

## 📝 Environment Variables

Create a `.env.local` file:

```env
# Solana RPC (optional - defaults to devnet)
NEXT_PUBLIC_SOLANA_RPC_URL=https://api.devnet.solana.com

# Relayer keypair for signing withdrawals (for production)
RELAYER_PRIVATE_KEY=your_base58_private_key
```

## ⚠️ Security Considerations

1. **Note Security**: Privacy notes contain secrets. Never share them publicly.
2. **Double-Spend Protection**: Nullifiers are tracked to prevent reuse.
3. **MVP Limitations**: This uses reveal-preimage (not ZK proofs). Full privacy requires:
   - Merkle tree of commitments
   - ZK-SNARK proofs (Groth16/PLONK)
   - Trusted setup or KZG ceremony

## 🔮 Future Improvements

- [ ] Full ZK-SNARK integration (circom/snarkjs)
- [ ] Merkle tree commitment storage
- [ ] Multi-token support
- [ ] Anonymity set expansion
- [ ] Compliance modules
- [ ] Mainnet deployment

## 📜 License

MIT License - Use at your own risk.

---

Built with ❤️ for privacy on Solana
