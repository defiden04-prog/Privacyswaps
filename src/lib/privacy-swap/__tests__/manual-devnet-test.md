# Manual Devnet Testing Guide

This guide provides step-by-step instructions to manually test the Privacy Swap application on Solana Devnet.

## Prerequisites

1. **Solana Wallet** (Phantom, Solflare, or any Solana wallet)
2. **Devnet SOL** (Get from https://faucet.solana.com)
3. **Devnet USDC/USDT** (Get from SPL Token Faucet)

## Setup Steps

### 1. Get Devnet SOL

1. Go to https://faucet.solana.com
2. Enter your wallet address
3. Request 2 SOL for testing

### 2. Get Devnet USDC and USDT

```bash
# Install Solana CLI if not already installed
sh -c "$(curl -sSfL https://release.solana.com/stable/install)"

# Set to devnet
solana config set --url https://api.devnet.solana.com

# Airdrop devnet USDC (mint: 4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU)
spl-token create-account 4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU
spl-token mint 4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU 1000

# Airdrop devnet USDT (mint: Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr)
spl-token create-account Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr
spl-token mint Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr 1000
```

## Test Cases

### Test Case 1: SOL Shield (Deposit)

**Objective**: Shield SOL using privacy note

**Steps**:
1. Open the application
2. Connect your Solana wallet
3. Ensure you're on Devnet
4. Select "Shield" tab
5. Select "SOL" token
6. Enter amount: `0.1` SOL
7. Click "🔐 Generate Privacy Note"
8. **IMPORTANT**: Copy and save the generated note somewhere safe
9. Click "🛡️ Shield SOL"
10. Approve the transaction in your wallet

**Expected Result**:
- Transaction succeeds
- Privacy note is displayed
- Log shows "Successfully deposited 0.1000 SOL. Save your note!"
- Your wallet balance decreases by 0.1 SOL (plus gas)

---

### Test Case 2: SOL Unshield (Withdraw)

**Objective**: Unshield SOL to a recipient address

**Steps**:
1. Open the application
2. Select "Unshield" tab
3. Paste the privacy note from Test Case 1
4. Enter a recipient Solana address (can be your own or a new address)
5. Click "🔓 Unshield Funds"

**Expected Result**:
- Transaction is processed via relayer
- Log shows "Successfully withdrew 0.1000 SOL to [recipient]..."
- Recipient address receives 0.1 SOL
- Transaction signature is displayed

---

### Test Case 3: USDC Shield (Deposit)

**Objective**: Shield USDC using privacy note

**Steps**:
1. Open the application
2. Connect wallet (already connected)
3. Select "Shield" tab
4. Click on token dropdown and select "USDC"
5. Enter amount: `50` USDC
6. Click "🔐 Generate Privacy Note"
7. Copy and save the note
8. Click "🛡️ Shield USDC"
9. Approve the transaction

**Expected Result**:
- Transaction succeeds
- Note displayed with "Amount: 50.00 USDC"
- Log shows "Successfully deposited 50.00 USDC. Save your note!"
- USDC balance decreases by 50

---

### Test Case 4: USDC Unshield (Withdraw)

**Objective**: Unshield USDC to recipient

**Steps**:
1. Select "Unshield" tab
2. Paste USDC privacy note
3. Note preview shows "Amount: 50.00 USDC"
4. Enter recipient address
5. Click "🔓 Unshield Funds"

**Expected Result**:
- Withdrawal succeeds
- Recipient receives 50 USDC
- Log shows success with transaction signature

---

### Test Case 5: USDT Shield (Deposit)

**Objective**: Shield USDT using privacy note

**Steps**:
1. Select "Shield" tab
2. Click token dropdown and select "USDT"
3. Enter amount: `25.50` USDT
4. Click "🔐 Generate Privacy Note"
5. Save the note
6. Click "🛡️ Shield USDT"

**Expected Result**:
- Transaction succeeds
- Note shows "Amount: 25.50 USDT"
- USDT balance decreases by 25.50

---

### Test Case 6: USDT Unshield (Withdraw)

**Objective**: Unshield USDT to recipient

**Steps**:
1. Select "Unshield" tab
2. Paste USDT privacy note
3. Note preview shows "Amount: 25.50 USDT"
4. Enter recipient address
5. Click "🔓 Unshield Funds"

**Expected Result**:
- Withdrawal succeeds
- Recipient receives 25.50 USDT

---

### Test Case 7: Invalid Note Handling

**Objective**: Test error handling with invalid note

**Steps**:
1. Select "Unshield" tab
2. Paste an invalid note string (e.g., "invalidnote123")
3. Enter recipient address
4. Click "🔓 Unshield Funds"

**Expected Result**:
- Error message: "Invalid note format" or similar
- No transaction is sent
- Log shows error

---

### Test Case 8: Token Switching

**Objective**: Test switching between tokens

**Steps**:
1. Select "Shield" tab
2. Select "SOL", enter amount `0.5`
3. Generate note
4. Switch to "USDC" using dropdown
5. Notice note is cleared
6. Enter new amount `100` USDC
7. Generate new note

**Expected Result**:
- Previous note is cleared when switching tokens
- New note is generated for selected token
- Amount input persists during token switch

---

### Test Case 9: Network Indicator

**Objective**: Verify network indicator shows devnet

**Steps**:
1. Look at the network indicator on the page

**Expected Result**:
- Network indicator shows "Devnet"
- Indicator has a pulsing dot animation

---

### Test Case 10: Log Panel

**Objective**: Verify all actions are logged

**Steps**:
1. Perform any shield or unshield operation
2. Scroll down to view the log panel

**Expected Result**:
- All actions appear in the log
- Logs show timestamps
- Transaction signatures are clickable (if implemented)
- Logs show proper status (pending/success/error)

---

## Testing Checklist

### Shield (Deposit) Tests
- [ ] SOL shield works
- [ ] USDC shield works
- [ ] USDT shield works
- [ ] Privacy note is generated correctly
- [ ] Privacy note can be copied
- [ ] Transaction is confirmed on-chain
- [ ] Balance updates correctly

### Unshield (Withdraw) Tests
- [ ] SOL unshield works
- [ ] USDC unshield works
- [ ] USDT unshield works
- [ ] Note parsing works correctly
- [ ] Recipient receives correct amount
- [ ] Transaction is confirmed on-chain

### UI/UX Tests
- [ ] Token dropdown works
- [ ] Token switching clears note
- [ ] Animations are smooth
- [ ] Buttons are properly disabled when needed
- [ ] Loading states display correctly
- [ ] Error messages are clear

### Error Handling Tests
- [ ] Invalid note shows error
- [ ] Invalid recipient address shows error
- [ ] Invalid amount shows error
- [ ] Wallet disconnection is handled
- [ ] Transaction rejection is handled

## Troubleshooting

### Transaction Fails
- Ensure you have enough SOL for gas fees
- Check you have enough token balance
- Verify you're connected to devnet
- Check wallet is properly connected

### Token Not Showing
- Ensure you have the token in your wallet
- Create token account if needed
- Airdrop tokens using CLI

### Note Parsing Error
- Ensure note string is complete
- Check for any extra spaces
- Verify note was generated for correct token

## Notes

- **Save your privacy notes!** You cannot recover funds without them
- Test with small amounts first
- Transaction signatures can be viewed on Solana Explorer (switch to devnet)
- Devnet can be slower than mainnet
- If relayer API is not deployed, unshield tests will fail (this is expected for demo)

## Success Criteria

All test cases pass with:
- ✅ No console errors
- ✅ Smooth animations
- ✅ Clear user feedback
- ✅ Correct balance updates
- ✅ Proper error handling
