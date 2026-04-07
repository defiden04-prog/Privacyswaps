# Troubleshooting: Insufficient Funds Error

## ❌ Error Message
```
Error: Insufficient token balance
Details: Insufficient balance. Required: X, Available: Y
Message: Transaction simulation failed: Error processing Instruction 4: custom program error: 0x1
Logs: "Program log: Error: insufficient funds"
```

## 🎯 What This Means

The error occurs when your wallet doesn't have enough tokens to perform a privacy swap operation (Send, Deposit, or Withdraw). This is **not a bug in the application** — it's a validation to prevent failed transactions.

### Affected Operations:
- **Send**: Transferring tokens privately requires tokens in your account
- **Deposit/Shield**: Shielding tokens requires tokens in your account
- **Withdraw/Unshield**: Requires enough SOL for transaction fees

---

## ✅ How to Fix (Step by Step)

### Step 1: Get Devnet SOL
Devnet SOL is required for transaction fees.

```bash
# Visit the Solana Devnet Faucet
https://faucet.solana.com

# Enter your wallet address
# Request 2-3 SOL (accounts refresh every ~24 hours)
```

**Via CLI:**
```bash
solana airdrop 2 <YOUR_ADDRESS> --url devnet
```

### Step 2: Get Token Balances

Depending on which tokens you want to use:

#### For USDC:
1. Visit **Jupiter DEX** (devnet)
2. Swap SOL → USDC
3. Or use a **testnet faucet** if available

#### For USDT:
1. Visit **Jupiter DEX** (devnet)  
2. Swap SOL → USDT
3. Or use a **testnet faucet** if available

#### For SOL transfers:
- You already have SOL from Step 1
- Just ensure you have more than 0.01 SOL (for fees + transfer)

### Step 3: Create Token Accounts

Some tokens require you to create an **Associated Token Account (ATA)** first:

```bash
# Install Solana CLI if needed
npm install -g @solana-labs/web3.js

# Create USDC ATA (if it doesn't exist)
spl-token create-account --owner <YOUR_ADDRESS> 4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU --url devnet

# Create USDT ATA (if needed)
spl-token create-account --owner <YOUR_ADDRESS> Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr --url devnet
```

### Step 4: Verify Your Balance

```bash
# Check token balance
spl-token balance 4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU --owner <YOUR_ADDRESS> --url devnet

# Check SOL balance
solana balance <YOUR_ADDRESS> --url devnet
```

### Step 5: Retry Privacy Swap Operation

Once your wallet is funded, return to the Privacy Swap interface and retry your operation.

---

## 🔍 Minimum Balance Requirements

| Operation | Token | Minimum Required |
|-----------|-------|------------------|
| **Send** | SOL | 0.01 SOL + transfer amount |
| **Send** | USDC/USDT | Full amount to transfer |
| **Deposit** | SOL | 0.01 SOL + shield amount |
| **Deposit** | USDC/USDT | Full amount to shield |
| **Withdraw** | (any) | 0.01 SOL for fees |

---

## 🆘 Common Issues & Solutions

### Issue: Airdrop Failed
**Problem**: `Error: This endpoint has received too many requests`

**Solution**: 
- Wait 24 hours for airdrop cooldown
- Try alternative faucets or devnet endpoints
- Use `https://api.devnet.solana.com` if `https://faucet.solana.com` is rate-limited

### Issue: Token Account Not Found
**Problem**: `Error: Token account not found. Create an account with this token first.`

**Solution**:
```bash
# Create the token account
spl-token create-account <MINT_ADDRESS> --url devnet
```

### Issue: Still Getting Insufficient Funds After Funding
**Problem**: Balance shows but error persists

**Solution**:
1. Wait 1-2 minutes for blockchain confirmation
2. Refresh your wallet app (disconnect and reconnect)
3. Check you're on **Devnet** network
4. Verify the address is spelled correctly

### Issue: Wallet Not Connected
**Problem**: Can't perform any operation

**Solution**:
1. Click "Connect Wallet" button
2. Ensure you're **on Devnet** in your wallet settings
3. Confirm the connection in your wallet extension
4. Reload the page if needed

---

## 💡 Quick Reference: Devnet Resources

| Resource | Link |
|----------|------|
| Solana Devnet Faucet | https://faucet.solana.com |
| Jupiter DEX (Devnet) | https://jup.ag (select devnet) |
| Solana CLI | `npm install -g @solana-labs/web3.js` |
| Check Balance | `solana balance <ADDRESS> --url devnet` |
| Block Explorer | https://explorer.solana.com?cluster=devnet |

---

## 🎓 Testing Without Real Tokens (Mock Mode)

For development/testing without devnet funding:

```bash
# Run verification script (simulation mode)
npm run verify

# This tests all core functionality without requiring real tokens
```

---

## 📝 Still Having Issues?

1. Check your wallet is on **Devnet** (not Mainnet!)
2. Verify address balance: `solana balance <ADDRESS> --url devnet`
3. Check token account exists: `spl-token accounts --owner <YOUR_ADDRESS> --url devnet`
4. Ensure >0.01 SOL for fees
5. Wait for blockchain confirmation (30 seconds - 2 minutes)

**Contact Support**: Include error logs from browser console (F12 → Console tab)
