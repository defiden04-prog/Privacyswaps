import { NextRequest, NextResponse } from 'next/server';
import { PublicKey, Connection, LAMPORTS_PER_SOL } from '@solana/web3.js';
import {
  getPrivateTokenInfo,
  MAGICBLOCK_API_BASE_URL,
  MAGICBLOCK_NEW_API_BASE_URL,
  MAGICBLOCK_DEVNET_RPC_URL,
  MagicBlockTransactionResponse,
  normalizePrivateTokenAmount,
} from '@/lib/privacy-swap/magicblock';
import { getAssociatedTokenAddress } from '@solana/spl-token';
import { createError, ERROR_CODES, logError, withTimeout } from '@/lib/error-handling';

interface SendRequest {
  tokenMint: string;
  amount: string;
  sender: string;
  recipient: string;
  referrer?: string;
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
    const body: SendRequest = await request.json();
    const { tokenMint, amount, sender, recipient, referrer } = body;

    // Validate required fields
    if (!tokenMint || !amount || !sender || !recipient) {
      const error = createError(ERROR_CODES.VALIDATION_ERROR, 'Missing required fields: tokenMint, amount, sender, recipient');
      logError(error, { body });
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 400 }
      );
    }

    // Validate token support
    const token = getPrivateTokenInfo(tokenMint);
    if (!token) {
      const error = createError(ERROR_CODES.INVALID_TOKEN, 'Private send currently supports devnet SOL, USDC and USDT only.');
      logError(error, { tokenMint });
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 400 }
      );
    }

    // Validate addresses
    let senderPubkey: PublicKey;
    let recipientPubkey: PublicKey;
    try {
      senderPubkey = new PublicKey(sender);
      recipientPubkey = new PublicKey(recipient);
    } catch (error) {
      const validationError = createError(ERROR_CODES.INVALID_ADDRESS, 'Invalid sender or recipient address');
      logError(validationError, { sender, recipient, originalError: error });
      return NextResponse.json(
        { error: validationError.message, code: validationError.code },
        { status: 400 }
      );
    }

    // Validate sender and recipient are different
    if (senderPubkey.equals(recipientPubkey)) {
      const error = createError(ERROR_CODES.VALIDATION_ERROR, 'Sender and recipient cannot be the same');
      logError(error, { sender, recipient });
      return NextResponse.json(
        { error: error.message, code: error.code },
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

    const normalizedAmount = normalizePrivateTokenAmount(amountBigInt, tokenMint);

    // Check token balance upfront
    try {
      const balanceCheck = await withTimeout(
        checkPrivateTokenBalance(sender, tokenMint, amountBigInt),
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
            hint: `You must shield/deposit more ${token.symbol} into your private balance first.`
          }
        );
        logError(error, { sender, tokenMint, amount: amountBigInt.toString() });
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
      logError(balanceError, { sender, tokenMint, originalError: error });
      return NextResponse.json(
        { error: balanceError.message, code: balanceError.code },
        { status: 500 }
      );
    }

    // Fee & Distribution Logic
    const feeAmount = (amountBigInt * BigInt(120)) / BigInt(10000); // 1.2% total fee
    const netAmount = amountBigInt - feeAmount;
    const referralAmount = (feeAmount * BigInt(40)) / BigInt(100);  // 40% of fee to referral
    const treasuryAmount = feeAmount - referralAmount;              // 60% of fee to treasury

    const TREASURY_WALLET = "HmtWAYrHpQX3CbGDk9vTf8cMspJPHRDMHnLce4sxmVwa";
    const REFERRAL_WALLET = referrer || "7UwkYvW2p5T9A4TzX1R8Mpw2M4E2p5T9A4TzX1R8Mpw2";

    const baseParams = {
      from: sender,
      mint: tokenMint,
      visibility: 'private',
      fromBalance: 'ephemeral',
      toBalance: 'ephemeral',
      cluster: 'devnet',
      initIfMissing: true,
      initAtasIfMissing: true,
      initVaultIfMissing: true,
    };

    // Parallel calls for faster transaction generation
    let netTx: MagicBlockTransactionResponse;
    let treasuryTx: MagicBlockTransactionResponse;
    let referralTx: MagicBlockTransactionResponse;

    const calls = [];
    
    // Net transfer
    if (netAmount > BigInt(0)) {
      calls.push(callMagicBlockNew<MagicBlockTransactionResponse>('/v1/spl/transfer', {
          ...baseParams,
          to: recipient,
          amount: Number(netAmount.toString()),
          memo: 'Privacy Swap Transfer'
      }));
    } else {
      calls.push(Promise.resolve(null));
    }
    
    // Treasury fee transfer
    if (treasuryAmount > BigInt(0)) {
      calls.push(callMagicBlockNew<MagicBlockTransactionResponse>('/v1/spl/transfer', {
          ...baseParams,
          to: TREASURY_WALLET,
          amount: Number(treasuryAmount.toString()),
          memo: 'Protocol Fee'
      }));
    } else {
      calls.push(Promise.resolve(null));
    }
    
    // Referral fee transfer
    if (referralAmount > BigInt(0)) {
      calls.push(callMagicBlockNew<MagicBlockTransactionResponse>('/v1/spl/transfer', {
          ...baseParams,
          to: REFERRAL_WALLET,
          amount: Number(referralAmount.toString()),
          memo: 'Referral Reward'
      }));
    } else {
      calls.push(Promise.resolve(null));
    }

    try {
      [netTx, treasuryTx, referralTx] = await Promise.all(calls) as any;
    } catch (error) {
      const apiError = createError(ERROR_CODES.MAGICBLOCK_ERROR, 'Failed to create fee-routed transfer transactions');
      logError(apiError, { sender, recipient, tokenMint, originalError: error });
      return NextResponse.json(
        { error: apiError.message, code: apiError.code },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        network: 'solana-devnet',
        tokenMint,
        amount,
        transactions: [
          ...(netTx ? [{
            label: `Send ${token.symbol} (net of 1.2% fee)`,
            transaction: netTx.transactionBase64 || netTx.transaction || '',
            message: netTx.message || 'Transfer executed',
            sendTo: netTx.sendTo || 'ephemeral',
          }] : []),
          ...(treasuryTx ? [{
            label: `Distribute Protocol Fee (0.72%)`,
            transaction: treasuryTx.transactionBase64 || treasuryTx.transaction || '',
            message: treasuryTx.message || 'Fee executed',
            sendTo: treasuryTx.sendTo || 'ephemeral',
          }] : []),
          ...(referralTx ? [{
            label: `Distribute Referral Reward (0.48%)`,
            transaction: referralTx.transactionBase64 || referralTx.transaction || '',
            message: referralTx.message || 'Referral executed',
            sendTo: referralTx.sendTo || 'ephemeral',
          }] : []),
        ],
      },
    });
  } catch (error) {
    const unexpectedError = createError(ERROR_CODES.UNKNOWN_ERROR, 'An unexpected error occurred during send');
    logError(unexpectedError, { originalError: error });
    return NextResponse.json(
      { error: unexpectedError.message, code: unexpectedError.code },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    service: 'PrivacySwap Send API',
    version: '3.0.0',
    network: 'solana-devnet',
    provider: 'magicblock',
    tokens: ['SOL', 'USDC', 'USDT'],
  });
}
