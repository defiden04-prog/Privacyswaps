import { NextRequest, NextResponse } from 'next/server';
import { PublicKey } from '@solana/web3.js';
import bs58 from 'bs58';
import * as nacl from 'tweetnacl';
import {
  createError,
  ERROR_CODES,
  logError,
} from '@/lib/error-handling';

const SUPPORTED_CHAINS = ['ethereum', 'bsc', 'polygon', 'arbitrum'];

// Fee configuration
const FEE_PERCENTAGE = 1.2; // 1.2% fee
const FEE_BPS = 120; // 1.2% = 120 basis points
const FEE_COLLECTION_WALLET = 'HmtWAYrHpQX3CbGDk9vTf8cMspJPHRDMHnLce4sxmVwa';

const bridgeTransactions = new Map<string, {
  status: 'pending' | 'confirming' | 'completed' | 'failed';
  fromChain: string;
  toChain: string;
  tokenMint: string;
  amount: string;
  sourceAddress: string;
  destinationAddress: string;
  sourceTxSignature?: string;
  destinationTxHash?: string;
  createdAt: number;
  updatedAt: number;
}>();

interface BridgeRequest {
  fromChain: string;
  toChain: string;
  tokenMint: string;
  amount: string;
  sourceAddress: string;
  destinationAddress: string;
  sourceTxSignature?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: BridgeRequest = await request.json();
    const { fromChain, toChain, tokenMint, amount, sourceAddress, destinationAddress, sourceTxSignature } = body;

    // Validate required fields
    if (!fromChain || !toChain || !tokenMint || !amount || !sourceAddress || !destinationAddress) {
      const error = createError(ERROR_CODES.VALIDATION_ERROR, 'Missing required fields: fromChain, toChain, tokenMint, amount, sourceAddress, destinationAddress');
      logError(error, { body });
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 400 }
      );
    }

    // Validate fromChain (currently only Solana supported)
    if (fromChain !== 'solana') {
      const error = createError(ERROR_CODES.INVALID_CHAIN, 'Currently only supporting bridges FROM Solana');
      logError(error, { fromChain });
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 400 }
      );
    }

    // Validate toChain
    if (!SUPPORTED_CHAINS.includes(toChain)) {
      const error = createError(ERROR_CODES.INVALID_CHAIN, `Unsupported destination chain: ${toChain}. Supported: ${SUPPORTED_CHAINS.join(', ')}`);
      logError(error, { toChain, supportedChains: SUPPORTED_CHAINS });
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 400 }
      );
    }

    // Validate source address
    try {
      new PublicKey(sourceAddress);
    } catch (error) {
      const validationError = createError(ERROR_CODES.INVALID_ADDRESS, 'Invalid Solana source address');
      logError(validationError, { sourceAddress, originalError: error });
      return NextResponse.json(
        { error: validationError.message, code: validationError.code },
        { status: 400 }
      );
    }

    // Validate destination address
    if (!destinationAddress.startsWith('0x') || destinationAddress.length !== 42) {
      const error = createError(ERROR_CODES.INVALID_ADDRESS, 'Invalid EVM destination address. Expected 0x-prefixed 40 character hex string');
      logError(error, { destinationAddress });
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

    // Calculate 1.2% fee
    const bridgeFee = (amountBigInt * BigInt(FEE_BPS)) / BigInt(10000);
    const amountAfterFee = amountBigInt - bridgeFee;

    const bridgeId = `bridge_${Date.now()}_${bs58.encode(nacl.randomBytes(8)).slice(0, 12)}`;

    const bridgeRecord = {
      status: 'pending' as const,
      fromChain,
      toChain,
      tokenMint,
      amount,
      sourceAddress,
      destinationAddress,
      sourceTxSignature,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    bridgeTransactions.set(bridgeId, bridgeRecord);

    setTimeout(() => {
      const record = bridgeTransactions.get(bridgeId);
      if (record && record.status === 'pending') {
        record.status = 'confirming';
        record.updatedAt = Date.now();
      }
    }, 2000);

    setTimeout(() => {
      const record = bridgeTransactions.get(bridgeId);
      if (record && record.status === 'confirming') {
        record.status = 'completed';
        record.destinationTxHash = '0x' + bs58.encode(nacl.randomBytes(32)).slice(0, 64);
        record.updatedAt = Date.now();
      }
    }, 10000);

    console.log('Bridge Request:', {
      bridgeId,
      fromChain,
      toChain,
      tokenMint,
      amount,
      amountAfterFee: amountAfterFee.toString(),
      bridgeFee: bridgeFee.toString(),
      sourceAddress,
      destinationAddress,
      timestamp: new Date().toISOString(),
    });

    const estimatedTimeSeconds = {
      ethereum: 900,
      bsc: 300,
      polygon: 180,
      arbitrum: 120,
    }[toChain] || 600;

    return NextResponse.json({
      success: true,
      data: {
        bridgeId,
        fromChain,
        toChain,
        tokenMint,
        inputAmount: amount,
        outputAmount: amountAfterFee.toString(),
        bridgeFee: bridgeFee.toString(),
        bridgeFeePercentage: FEE_PERCENTAGE,
        bridgeFeeBps: FEE_BPS,
        feeCollectionWallet: FEE_COLLECTION_WALLET,
        sourceAddress,
        destinationAddress,
        status: 'pending',
        estimatedTimeSeconds,
        network: 'devnet',
        createdAt: bridgeRecord.createdAt,
      },
    });
  } catch (error) {
    const unexpectedError = createError(ERROR_CODES.UNKNOWN_ERROR, 'An unexpected error occurred during bridge request');
    logError(unexpectedError, { originalError: error });
    return NextResponse.json(
      { error: unexpectedError.message, code: unexpectedError.code },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const bridgeId = searchParams.get('bridgeId');

  if (bridgeId) {
    const record = bridgeTransactions.get(bridgeId);
    if (!record) {
      return NextResponse.json({ error: 'Bridge transaction not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: {
        bridgeId,
        ...record,
      },
    });
  }

  return NextResponse.json({
    service: 'PrivacySwap Bridge API',
    version: '1.0.0',
    network: 'devnet',
    status: 'operational',
    supportedChains: {
      from: ['solana'],
      to: SUPPORTED_CHAINS,
    },
    bridgeFeePercentage: FEE_PERCENTAGE,
    bridgeFeeBps: FEE_BPS,
    feeCollectionWallet: FEE_COLLECTION_WALLET,
    activeBridges: bridgeTransactions.size,
  });
}
