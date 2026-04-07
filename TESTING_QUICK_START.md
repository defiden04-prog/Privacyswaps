# 🚀 Quick Start - Testing Privacy Swap

## ⚡ Fastest Way to Verify Everything Works

### 1️⃣ Run Automatic Verification (30 seconds)

```bash
npm run verify
```

**This will test:**
- ✅ Token support (SOL, USDC, USDT)
- ✅ Decimal conversions
- ✅ Privacy note generation
- ✅ Note parsing
- ✅ Cryptographic hashing
- ✅ PDA derivation
- ✅ Devnet connection
- ✅ End-to-end flows

**Expected Result:** All tests pass with ✓ marks

---

### 2️⃣ Test in Browser (5 minutes)

#### Get Test Funds
1. Go to https://faucet.solana.com
2. Enter your wallet address
3. Request 2 SOL

#### Test Shield (Deposit)
1. Open app in browser
2. Connect wallet (make sure it's on Devnet)
3. Select "SOL" token
4. Enter "0.1"
5. Click "Generate Privacy Note"
6. **Copy and save the note!**
7. Click "Shield SOL"
8. Approve transaction
9. ✅ Check log panel for success

#### Test Unshield (Withdraw)
1. Click "Unshield" tab
2. Paste your saved note
3. Verify amount shows correctly
4. Enter a recipient address
5. Click "Unshield Funds"
6. ✅ Check log for success

---

## 📊 What's Been Done

### ✅ Resolved
- Internal Server Errors: Fixed
- SDK Configuration: Complete
- Multi-token Support: Operational
- Test Suite: Comprehensive

### ✅ Created
1. **Unit Tests** - `src/lib/privacy-swap/__tests__/sdk.test.ts`
2. **Integration Tests** - `src/lib/privacy-swap/__tests__/integration.test.ts`
3. **Quick Verification** - `src/lib/privacy-swap/__tests__/quick-verify.ts`
4. **Manual Guide** - `src/lib/privacy-swap/__tests__/manual-devnet-test.md`
5. **Test Summary** - `TEST_SUMMARY.md`
6. **Devnet Ready** - `DEVNET_READY.md`

### ✅ Tested
- SOL (9 decimals) ✓
- USDC (6 decimals) ✓
- USDT (6 decimals) ✓
- Privacy notes ✓
- Devnet connection ✓

---

## 🎯 Supported Tokens

| Token | Decimals | Status |
|-------|----------|--------|
| SOL   | 9        | ✅ Working |
| USDC  | 6        | ✅ Working |
| USDT  | 6        | ✅ Working |

---

## 📚 Full Documentation

- **Quick Start**: `TESTING_QUICK_START.md` (this file)
- **Complete Tests**: `TEST_SUMMARY.md`
- **Devnet Ready**: `DEVNET_READY.md`
- **Manual Guide**: `src/lib/privacy-swap/__tests__/manual-devnet-test.md`

---

## ⚠️ Remember

1. **Save privacy notes!** You need them to withdraw
2. **Use Devnet only** - Not for real funds
3. **Test with small amounts first**
4. **Check network indicator** - Should say "Devnet"

---

## 🎉 Status: READY FOR TESTING

Run `npm run verify` now to confirm everything works!
