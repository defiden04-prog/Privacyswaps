import { NextRequest, NextResponse } from 'next/server';
import { PublicKey, Connection, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { getAssociatedTokenAddress } from '@solana/spl-token';
import {
  getPrivateTokenInfo,
  MAGICBLOCK_API_BASE_URL,
  MAGICBLOCK_NEW_API_BASE_URL,
  MAGICBLOCK_DEVNET_RPC_URL,
  MagicBlockTransactionResponse,
  normalizePrivateTokenAmount,
} from '@/lib/privacy-swap/magicblock';
import { createError, ERROR_CODES, logError, withTimeout } from '@/lib/error-handling';

interface DepositRequest {
  owner: string;
  amount: string;
  mint: string;
  phase?: 'init' | 'deposit';
}

async function callMagicBlock<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const response = await fetch(`${MAGICBLOCK_API_BASE_URL}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`MagicBlock ${path} failed (${response.status}): ${errorText}`);
  }

  return response.json() as Promise<T>;
}

async function callMagicBlockNew<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const response = await fetch(`${MAGICBLOCK_NEW_API_BASE_URL}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    let errorMsg = await response.text();
    try {
      const parsed = JSON.parse(errorMsg);
      errorMsg = parsed.error?.message || parsed.message || errorMsg;
    } catch { /* empty */ }
    throw new Error(`MagicBlock ${path} failed (${response.status}): ${errorMsg}`);
  }

  return response.json() as Promise<T>;
}

async function checkTokenBalance(ownerAddress: string, tokenMint: string, requiredAmount: bigint): Promise<{ sufficient: boolean; balance: bigint; error?: string }> {
  try {
    const connection = new Connection(MAGICBLOCK_DEVNET_RPC_URL, 'confirmed');
    const ownerPubkey = new PublicKey(ownerAddress);

    // Check base SOL for L1 transaction signatures & init rent (needs ~0.012 devnet SOL buffer)
    const baseSolBalance = await connection.getBalance(ownerPubkey);
    const rentExemptionBuffer = BigInt(Math.floor(0.012 * LAMPORTS_PER_SOL));

    // Handle SOL (native token) differently
    if (tokenMint === 'So11111111111111111111111111111111111111112') { // SOL mint
      const balanceBigInt = BigInt(baseSolBalance);
      const requiredWithRent = requiredAmount + rentExemptionBuffer;

      return {
        sufficient: balanceBigInt >= requiredWithRent,
        balance: balanceBigInt,
        error: balanceBigInt < requiredWithRent
          ? `Insufficient SOL balance. Required: ${(Number(requiredWithRent) / LAMPORTS_PER_SOL).toFixed(4)} SOL (incl. rent fees), Available: ${(Number(balanceBigInt) / LAMPORTS_PER_SOL).toFixed(4)} SOL`
          : undefined
      };
    }

    // For SPL tokens, fail early if they cannot afford the Solana fees for init accounts
    if (BigInt(baseSolBalance) < rentExemptionBuffer) {
      return {
        sufficient: false,
        balance: BigInt(baseSolBalance),
        error: `Insufficient base SOL for Solana network rent & fees. Required: 0.012 SOL buffer. Available: ${(baseSolBalance / LAMPORTS_PER_SOL).toFixed(4)} SOL.`
      };
    }

    // Handle SPL tokens (USDC, USDT)
    const mintPubkey = new PublicKey(tokenMint);
    const ata = await getAssociatedTokenAddress(mintPubkey, ownerPubkey);

    const accountInfo = await connection.getAccountInfo(ata);
    if (!accountInfo) {
      return {
        sufficient: false,
        balance: BigInt(0),
        error: 'Token account not found. Create an account with this token first.'
      };
    }

    const balance = await connection.getTokenAccountBalance(ata);
    const balanceBigInt = BigInt(balance.value.amount);

    return {
      sufficient: balanceBigInt >= requiredAmount,
      balance: balanceBigInt,
      error: balanceBigInt < requiredAmount
        ? `Insufficient balance. Required: ${requiredAmount}, Available: ${balanceBigInt}`
        : undefined
    };
  } catch (error) {
    console.error('Balance check error:', error);
    return { sufficient: false, balance: BigInt(0), error: 'Failed to check balance' };
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: DepositRequest = await request.json();
    const { owner, amount, mint, phase = 'deposit' } = body;

    // Validate required fields
    if (!owner || amount === undefined || !mint) {
      const error = createError(ERROR_CODES.VALIDATION_ERROR, 'Missing required fields: owner, amount, mint');
      logError(error, { body });
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 400 }
      );
    }

    // Validate token support
    const token = getPrivateTokenInfo(mint);
    if (!token) {
      const error = createError(ERROR_CODES.INVALID_TOKEN, 'Private deposit currently supports devnet SOL, USDC and USDT only.');
      logError(error, { mint });
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 400 }
      );
    }

    // Validate addresses
    try {
      new PublicKey(owner);
      new PublicKey(mint);
    } catch (error) {
      const validationError = createError(ERROR_CODES.INVALID_ADDRESS, 'Invalid owner or mint address');
      logError(validationError, { owner, mint, originalError: error });
      return NextResponse.json(
        { error: validationError.message, code: validationError.code },
        { status: 400 }
      );
    }

    // Validate amount
    let amountBigInt: bigint;
    try {
      amountBigInt = BigInt(amount);
      if (phase !== 'init' && amountBigInt <= BigInt(0)) {
        throw new Error('Amount must be positive');
      }
    } catch (error) {
      const validationError = createError(ERROR_CODES.INVALID_AMOUNT, 'Invalid amount provided');
      logError(validationError, { amount, originalError: error });
      return NextResponse.json(
        { error: validationError.message, code: validationError.code },
        { status: 400 }
      );
    }

    const normalizedAmount = phase === 'init' ? 0 : normalizePrivateTokenAmount(amountBigInt, mint);

    // Check token balance for deposit operations (not for init phase)
    if (phase === 'deposit') {
      try {
        const balanceCheck = await withTimeout(
          checkTokenBalance(owner, mint, amountBigInt),
          10000, // 10 second timeout
          new Error('Balance check timed out')
        );

        if (!balanceCheck.sufficient) {
          const error = createError(
            ERROR_CODES.INSUFFICIENT_BALANCE,
            'Insufficient token balance for deposit',
            {
              details: balanceCheck.error,
              required: amountBigInt.toString(),
              available: balanceCheck.balance.toString(),
              hint: `Get ${token.symbol} from https://faucet.solana.com or a DEX`
            }
          );
          logError(error, { owner, mint, amount: amountBigInt.toString() });
          return NextResponse.json(
            {
              error: error.message,
              code: error.code,
              details: error.details
            },
            { status: 400 }
          );
        }
      } catch (error) {
        const balanceError = createError(ERROR_CODES.BALANCE_CHECK_FAILED, 'Failed to check token balance');
        logError(balanceError, { owner, mint, originalError: error });
        return NextResponse.json(
          { error: balanceError.message, code: balanceError.code },
          { status: 500 }
        );
      }
    }

    // Call MagicBlock API with timeout
    let depositTx: MagicBlockTransactionResponse;
    try {
      const payloadAmount = phase === 'init' ? 1 : Number(amountBigInt.toString());
      
      depositTx = await withTimeout(
        callMagicBlockNew<MagicBlockTransactionResponse>('/v1/spl/deposit', {
          owner: owner,
          mint,
          amount: payloadAmount,
          cluster: 'devnet',
          initIfMissing: true,
          initVaultIfMissing: true,
          initAtasIfMissing: true,
          idempotent: true
        }),
        30000, // 30 second timeout
        new Error('MagicBlock API timeout')
      );
    } catch (error) {
      const apiError = createError(ERROR_CODES.MAGICBLOCK_ERROR, 'Failed to create deposit transaction');
      logError(apiError, { owner, mint, amount: normalizedAmount, originalError: error });
      return NextResponse.json(
        { error: apiError.message, code: apiError.code },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        network: 'solana-devnet',
        mint,
        amount,
        transactions: [
          {
            label: phase === 'init' ? `Initialize private ${token.symbol} accounts` : `Deposit ${token.symbol} into private balance`,
            transaction: depositTx.transactionBase64 || depositTx.transaction || '',
            message: depositTx.message || 'Deposit executed',
          },
        ],
      },
    });
  } catch (error) {
    const unexpectedError = createError(ERROR_CODES.UNKNOWN_ERROR, 'An unexpected error occurred during deposit');
    logError(unexpectedError, { originalError: error });
    return NextResponse.json(
      { error: unexpectedError.message, code: unexpectedError.code },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    service: 'PrivacySwap Deposit API',
    version: '3.0.0',
    network: 'solana-devnet',
    provider: 'magicblock',
    tokens: ['SOL', 'USDC', 'USDT'],
  });
}
