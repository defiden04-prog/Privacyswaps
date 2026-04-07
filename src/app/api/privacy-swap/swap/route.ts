import { NextRequest, NextResponse } from 'next/server';
import { Connection, PublicKey } from '@solana/web3.js';
import bs58 from 'bs58';
import {
  createError,
  ERROR_CODES,
  logError,
  withTimeout,
} from '@/lib/error-handling';

const DEVNET_RPC_URL = 'https://api.devnet.solana.com';
const JUPITER_QUOTE_API = 'https://quote-api.jup.ag/v6/quote';

// Fee configuration
const FEE_PERCENTAGE = 1.2; // 1.2% fee
const FEE_BPS = 120; // 1.2% = 120 basis points
const FEE_COLLECTION_WALLET = 'HmtWAYrHpQX3CbGDk9vTf8cMspJPHRDMHnLce4sxmVwa';

const DEVNET_TOKENS: Record<string, { decimals: number; symbol: string; price: number }> = {
  'So11111111111111111111111111111111111111112': { decimals: 9, symbol: 'SOL', price: 150 },
  '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU': { decimals: 6, symbol: 'USDC', price: 1 },
  'Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr': { decimals: 6, symbol: 'USDT', price: 1 },
};

interface SwapQuoteRequest {
  inputMint: string;
  outputMint: string;
  amount: string;
  slippageBps?: number;
  userPublicKey?: string;
}

async function getSimulatedQuote(inputMint: string, outputMint: string, amount: string) {
  const inputToken = DEVNET_TOKENS[inputMint] || { decimals: 9, symbol: 'TOKEN', price: 1 };
  const outputToken = DEVNET_TOKENS[outputMint] || { decimals: 9, symbol: 'TOKEN', price: 1 };

  const inputAmountBigInt = BigInt(amount);
  // Calculate 1.2% fee
  const feeAmount = (inputAmountBigInt * BigInt(FEE_BPS)) / BigInt(10000);
  const amountAfterFee = inputAmountBigInt - feeAmount;

  const inputAmountNumber = Number(amountAfterFee) / Math.pow(10, inputToken.decimals);
  const outputAmountNumber = (inputAmountNumber * inputToken.price) / outputToken.price;
  const outputAmountSmallest = Math.floor(outputAmountNumber * Math.pow(10, outputToken.decimals));

  return {
    inputMint,
    outputMint,
    inputAmount: amount,
    outputAmount: outputAmountSmallest.toString(),
    feeAmount: feeAmount.toString(),
    feePercentage: FEE_PERCENTAGE,
    feeCollectionWallet: FEE_COLLECTION_WALLET,
    priceImpactPct: '0.1',
    slippageBps: 50,
    otherAmountThreshold: Math.floor(outputAmountSmallest * 0.995).toString(),
    swapMode: 'ExactIn',
    routePlan: [
      {
        swapInfo: {
          ammKey: 'devnet-simulated',
          label: 'Devnet Simulated Swap',
          inputMint,
          outputMint,
          inAmount: amountAfterFee.toString(),
          outAmount: outputAmountSmallest.toString(),
          feeAmount: feeAmount.toString(),
          feeMint: inputMint,
        },
        percent: 100,
      },
    ],
    contextSlot: Date.now(),
    timeTaken: 0.1,
  };
}

export async function POST(request: NextRequest) {
  try {
    const body: SwapQuoteRequest = await request.json();
    const { inputMint, outputMint, amount, slippageBps = 50, userPublicKey } = body;

    // Validate required fields
    if (!inputMint || !outputMint || !amount) {
      const error = createError(ERROR_CODES.VALIDATION_ERROR, 'Missing required fields: inputMint, outputMint, amount');
      logError(error, { body });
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

    // Validate slippage
    if (slippageBps < 0 || slippageBps > 10000) {
      const error = createError(ERROR_CODES.VALIDATION_ERROR, 'Slippage must be between 0 and 10000 basis points');
      logError(error, { slippageBps });
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 400 }
      );
    }

    // Get swap quote with timeout
    let quote;
    try {
      const url = new URL(JUPITER_QUOTE_API);
      url.searchParams.append('inputMint', inputMint);
      url.searchParams.append('outputMint', outputMint);
      url.searchParams.append('amount', amount);
      url.searchParams.append('slippageBps', slippageBps.toString());

      const response = await withTimeout(
        fetch(url.toString(), { signal: AbortSignal.timeout(5000) }),
        10000, // 10 second timeout
        new Error('Jupiter API timeout')
      );

      if (response.ok) {
        quote = await response.json();
      } else {
        // Fall back to simulated quote
        quote = await getSimulatedQuote(inputMint, outputMint, amount);
      }
    } catch (error) {
      // Fall back to simulated quote on any error
      try {
        quote = await getSimulatedQuote(inputMint, outputMint, amount);
      } catch (fallbackError) {
        const quoteError = createError(ERROR_CODES.QUOTE_FAILED, 'Failed to get swap quote');
        logError(quoteError, { inputMint, outputMint, amount, originalError: error, fallbackError });
        return NextResponse.json(
          { error: quoteError.message, code: quoteError.code },
          { status: 500 }
        );
      }
    }

    const swapId = `swap_${Date.now()}_${bs58.encode(new Uint8Array(8).map(() => Math.floor(Math.random() * 256))).slice(0, 8)}`;

    console.log('Swap Quote Request:', {
      swapId,
      inputMint,
      outputMint,
      inputAmount: amount,
      outputAmount: quote.outputAmount,
      slippageBps,
      userPublicKey,
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      data: {
        swapId,
        quote,
        network: 'devnet',
        status: 'quote_ready',
      },
    });
  } catch (error) {
    const unexpectedError = createError(ERROR_CODES.UNKNOWN_ERROR, 'An unexpected error occurred during swap quote');
    logError(unexpectedError, { originalError: error });
    return NextResponse.json(
      { error: unexpectedError.message, code: unexpectedError.code },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    service: 'PrivacySwap Swap API',
    version: '1.0.0',
    network: 'devnet',
    status: 'operational',
    supportedTokens: Object.entries(DEVNET_TOKENS).map(([mint, info]) => ({
      mint,
      ...info,
    })),
  });
}
