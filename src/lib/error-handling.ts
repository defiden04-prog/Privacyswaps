// Error handling utilities for Privacy Swap

export interface AppError {
  code: string;
  message: string;
  details?: any;
  timestamp: Date;
  context?: Record<string, any>;
}

export class PrivacySwapError extends Error {
  public readonly code: string;
  public readonly details?: any;
  public readonly context?: Record<string, any>;
  public readonly timestamp: Date;

  constructor(code: string, message: string, details?: any, context?: Record<string, any>) {
    super(message);
    this.name = 'PrivacySwapError';
    this.code = code;
    this.details = details;
    this.context = context;
    this.timestamp = new Date();
  }
}

// Error codes
export const ERROR_CODES = {
  // Wallet errors
  WALLET_NOT_CONNECTED: 'WALLET_NOT_CONNECTED',
  WALLET_CONNECTION_FAILED: 'WALLET_CONNECTION_FAILED',
  SIGNATURE_FAILED: 'SIGNATURE_FAILED',

  // Balance errors
  INSUFFICIENT_BALANCE: 'INSUFFICIENT_BALANCE',
  BALANCE_CHECK_FAILED: 'BALANCE_CHECK_FAILED',

  // Transaction errors
  TRANSACTION_FAILED: 'TRANSACTION_FAILED',
  TRANSACTION_TIMEOUT: 'TRANSACTION_TIMEOUT',
  INVALID_TRANSACTION: 'INVALID_TRANSACTION',

  // API errors
  API_REQUEST_FAILED: 'API_REQUEST_FAILED',
  API_INVALID_RESPONSE: 'API_INVALID_RESPONSE',
  NETWORK_ERROR: 'NETWORK_ERROR',

  // Validation errors
  INVALID_AMOUNT: 'INVALID_AMOUNT',
  INVALID_ADDRESS: 'INVALID_ADDRESS',
  INVALID_TOKEN: 'INVALID_TOKEN',

  // MagicBlock errors
  MAGICBLOCK_ERROR: 'MAGICBLOCK_ERROR',
  MAGICBLOCK_TIMEOUT: 'MAGICBLOCK_TIMEOUT',

  // Generic errors
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
  VALIDATION_ERROR: 'VALIDATION_ERROR'
} as const;

// Error messages
export const ERROR_MESSAGES = {
  [ERROR_CODES.WALLET_NOT_CONNECTED]: 'Please connect your wallet to continue',
  [ERROR_CODES.WALLET_CONNECTION_FAILED]: 'Failed to connect wallet. Please try again',
  [ERROR_CODES.SIGNATURE_FAILED]: 'Transaction signing failed. Please try again',
  [ERROR_CODES.INSUFFICIENT_BALANCE]: 'Insufficient token balance for this operation',
  [ERROR_CODES.BALANCE_CHECK_FAILED]: 'Failed to check account balance',
  [ERROR_CODES.TRANSACTION_FAILED]: 'Transaction failed. Please try again',
  [ERROR_CODES.TRANSACTION_TIMEOUT]: 'Transaction timed out. Please try again',
  [ERROR_CODES.INVALID_TRANSACTION]: 'Invalid transaction parameters',
  [ERROR_CODES.API_REQUEST_FAILED]: 'Request failed. Please check your connection',
  [ERROR_CODES.API_INVALID_RESPONSE]: 'Invalid response from server',
  [ERROR_CODES.NETWORK_ERROR]: 'Network error. Please check your connection',
  [ERROR_CODES.INVALID_AMOUNT]: 'Please enter a valid amount',
  [ERROR_CODES.INVALID_ADDRESS]: 'Please enter a valid address',
  [ERROR_CODES.INVALID_TOKEN]: 'Invalid token selected',
  [ERROR_CODES.MAGICBLOCK_ERROR]: 'Privacy protocol error. Please try again',
  [ERROR_CODES.MAGICBLOCK_TIMEOUT]: 'Privacy protocol timeout. Please try again',
  [ERROR_CODES.UNKNOWN_ERROR]: 'An unexpected error occurred. Please try again',
  [ERROR_CODES.VALIDATION_ERROR]: 'Please check your input and try again'
} as const;

// Error handling utilities
export const createError = (
  code: keyof typeof ERROR_CODES,
  details?: any,
  context?: Record<string, any>
): PrivacySwapError => {
  const message = ERROR_MESSAGES[code] || ERROR_MESSAGES[ERROR_CODES.UNKNOWN_ERROR];
  return new PrivacySwapError(code, message, details, context);
};

export const handleApiError = (error: any): PrivacySwapError => {
  if (error instanceof PrivacySwapError) {
    return error;
  }

  if (error?.response) {
    // API error with response
    const status = error.response.status;
    const data = error.response.data;

    if (status === 400 && data?.error) {
      return createError(ERROR_CODES.VALIDATION_ERROR, data, { status, originalError: error });
    }

    if (status >= 500) {
      return createError(ERROR_CODES.API_REQUEST_FAILED, data, { status, originalError: error });
    }

    return createError(ERROR_CODES.API_INVALID_RESPONSE, data, { status, originalError: error });
  }

  if (error?.code === 'NETWORK_ERROR' || error?.message?.includes('fetch')) {
    return createError(ERROR_CODES.NETWORK_ERROR, error, { originalError: error });
  }

  return createError(ERROR_CODES.UNKNOWN_ERROR, error, { originalError: error });
};

export const logError = (error: PrivacySwapError | Error, context?: Record<string, any>) => {
  const errorData = {
    name: error.name,
    message: error.message,
    stack: error.stack,
    timestamp: new Date().toISOString(),
    context,
    ...(error instanceof PrivacySwapError && {
      code: error.code,
      details: error.details,
      errorContext: error.context
    })
  };

  console.error('PrivacySwap Error:', errorData);

  // In production, you would send this to an error reporting service
  if (process.env.NODE_ENV === 'production') {
    // sendToErrorReportingService(errorData);
  }
};

// Retry utility
export const withRetry = async <T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  delay: number = 1000
): Promise<T> => {
  let lastError: Error;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error as Error;

      if (attempt === maxRetries) {
        break;
      }

      // Exponential backoff
      await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, attempt - 1)));
    }
  }

  throw lastError!;
};

// Timeout utility
export const withTimeout = <T>(
  promise: Promise<T>,
  timeoutMs: number,
  timeoutError?: Error
): Promise<T> => {
  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      reject(timeoutError || new Error(`Operation timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    promise
      .then(resolve)
      .catch(reject)
      .finally(() => clearTimeout(timeoutId));
  });
};