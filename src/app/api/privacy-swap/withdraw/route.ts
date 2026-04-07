import { NextRequest, NextResponse } from 'next/server';
import { PublicKey } from '@solana/web3.js';
import {
  getPrivateTokenInfo,
  MAGICBLOCK_API_BASE_URL,
  MAGICBLOCK_NEW_API_BASE_URL,
  MAGICBLOCK_DEVNET_RPC_URL,
  MagicBlockTransactionResponse,
  normalizePrivateTokenAmount,
} from '@/lib/privacy-swap/magicblock';
import {
  createError,
  ERROR_CODES,
  logError,
  withTimeout,
} from '@/lib/error-handling';

interface WithdrawRequest {
  owner: string;
  amount: string;
  mint: string;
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

async function callMagicBlockNew<T>(path: string, body?: Record<string, unknown>, method: string = 'POST'): Promise<T> {
  const options: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
  };

  if (method !== 'GET' && body) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${MAGICBLOCK_NEW_API_BASE_URL}${path}`, options);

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

async function checkPrivateTokenBalance(ownerAddress: string, tokenMint: string, requiredAmount: bigint): Promise<{ sufficient: boolean; balance: bigint; error?: string }> {
  try {
    const response = await callMagicBlockNew<{ address: string; mint: string; location: string; balance: string }>(
      `/v1/spl/private-balance?address=${ownerAddress}&mint=${tokenMint}&cluster=devnet`,
      undefined,
      'GET'
    );
    
    const balanceBigInt = BigInt(response.balance);
    return {
      sufficient: balanceBigInt >= requiredAmount,
      balance: balanceBigInt,
      error: balanceBigInt < requiredAmount
        ? `Insufficient ephemeral balance. Required: ${requiredAmount}, Available: ${balanceBigInt}`
        : undefined
    };
  } catch (error) {
    console.error('Private balance check error:', error);
    return { sufficient: false, balance: BigInt(0), error: 'Failed to retrieve ephemeral balance' };
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: WithdrawRequest = await request.json();
    const { owner, amount, mint } = body;

    // Validate required fields
    if (!owner || !amount || !mint) {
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
      const error = createError(ERROR_CODES.INVALID_TOKEN, 'Private receive currently supports devnet SOL, USDC and USDT only.');
      logError(error, { mint });
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 400 }
      );
    }

    // Validate owner address
    let ownerPubkey: PublicKey;
    try {
      ownerPubkey = new PublicKey(owner);
    } catch (error) {
      const validationError = createError(ERROR_CODES.INVALID_ADDRESS, 'Invalid owner address');
      logError(validationError, { owner, originalError: error });
      return NextResponse.json(
        { error: validationError.message, code: validationError.code },
        { status: 400 }
      );
    }

    // Validate amount
    let amountBigInt: bigint;
    try {
      amountBigInt = BigInt(amount);
      if (amountBigInt <= BigInt(0)) {
        throw new Error('Amount must be positive');
      }
      if (amountBigInt > BigInt(Number.MAX_SAFE_INTEGER)) {
        throw new Error('Amount is too large for the current integration');
      }
    } catch (error) {
      const validationError = createError(ERROR_CODES.INVALID_AMOUNT, 'Invalid amount provided');
      logError(validationError, { amount, originalError: error });
      return NextResponse.json(
        { error: validationError.message, code: validationError.code },
        { status: 400 }
      );
    }

    try {
      const balanceCheck = await withTimeout(
        checkPrivateTokenBalance(owner, mint, amountBigInt),
        10000, // 10 second timeout
        new Error('Private balance check timed out')
      );

      if (!balanceCheck.sufficient) {
        const error = createError(
          ERROR_CODES.INSUFFICIENT_BALANCE,
          'Insufficient private balance',
          {
            details: balanceCheck.error,
            required: amountBigInt.toString(),
            available: balanceCheck.balance.toString(),
            hint: `You must shield/deposit more ${token.symbol} into your private balance first to withdraw.`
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

    // Protocol Fee Layer (1.2%)
    const feeAmount = (amountBigInt * BigInt(120)) / BigInt(10000);
    const netAmount = amountBigInt - feeAmount;

    // Execute single withdrawal transaction with timeout using new API
    let withdrawTx: MagicBlockTransactionResponse;
    try {
      withdrawTx = await withTimeout(
        callMagicBlockNew<MagicBlockTransactionResponse>('/v1/spl/withdraw', {
          owner,
          mint,
          amount: Number(netAmount.toString()),
          cluster: 'devnet',
          initIfMissing: true,
          initAtasIfMissing: true,
          idempotent: true
        }),
        30000, // 30 second timeout
        new Error('MagicBlock withdraw timeout')
      );
    } catch (error) {
      const apiError = createError(ERROR_CODES.MAGICBLOCK_ERROR, 'Failed to create withdrawal transaction');
      logError(apiError, { owner, mint, amount: netAmount.toString(), originalError: error });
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
            label: `Withdraw ${token.symbol} (incl. 1.2% fee)`,
            transaction: withdrawTx.transactionBase64 || withdrawTx.transaction || '',
            message: withdrawTx.message || 'Withdrawal executed',
            sendTo: withdrawTx.sendTo || 'base',
          },
        ],
      },
    });
  } catch (error) {
    const unexpectedError = createError(ERROR_CODES.UNKNOWN_ERROR, 'An unexpected error occurred during withdrawal');
    logError(unexpectedError, { originalError: error });
    return NextResponse.json(
      { error: unexpectedError.message, code: unexpectedError.code },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    service: 'PrivacySwap Withdraw API',
    version: '3.0.0',
    network: 'solana-devnet',
    provider: 'magicblock',
    tokens: ['SOL', 'USDC', 'USDT'],
  });
}
