## Insufficient Funds Error - Solution Guide

If you encounter an error like:
```
Error: Insufficient token balance
or
Program log: Error: insufficient funds
```

**This is not a bug!** Your wallet simply doesn't have the tokens needed for the operation.

### Quick Fix:
1. **Get Devnet SOL**: Visit https://faucet.solana.com
2. **Get USDC/USDT**: Use Jupiter DEX to swap SOL → USDC/USDT
3. **Ensure wallet is on Devnet** (not Mainnet!)
4. **Retry the operation**

### Detailed Troubleshooting:
See [TROUBLESHOOTING_INSUFFICIENT_FUNDS.md](./TROUBLESHOOTING_INSUFFICIENT_FUNDS.md) for complete instructions including:
- How to get devnet tokens
- How to create token accounts
- How to verify your balance
- Common issues and solutions

### Minimum Requirements:
- **Send SOL**: 0.01 SOL + transfer amount
- **Send USDC/USDT**: Full amount to transfer
- **Deposit/Shield**: Full amount to shield
- **Any operation**: >0.01 SOL for network fees

---

**Remember**: All tokens on devnet are for testing only. You cannot use real money or transfer to mainnet.
