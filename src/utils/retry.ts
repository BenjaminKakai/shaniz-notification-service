import { config } from '../config/env';
import { logger } from '../config/logger';

export interface RetryOptions {
  maxAttempts?: number;
  initialDelay?: number;
  backoffMultiplier?: number;
  maxDelay?: number;
  jitter?: boolean;
}

export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    maxAttempts = config.MAX_RETRY_ATTEMPTS,
    initialDelay = config.RETRY_INITIAL_DELAY_MS,
    backoffMultiplier = config.RETRY_BACKOFF_MULTIPLIER,
    maxDelay = config.RETRY_MAX_DELAY_MS,
    jitter = true,
  } = options;

  let lastError: Error | undefined;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      if (attempt === maxAttempts) {
        throw lastError;
      }

      const baseDelay = Math.min(initialDelay * Math.pow(backoffMultiplier, attempt - 1), maxDelay);
      const delay = jitter ? baseDelay * (0.5 + Math.random() * 0.5) : baseDelay;

      logger.warn('Retry attempt failed, waiting before retry', {
        attempt,
        maxAttempts,
        delay,
        error: lastError.message,
      });

      await sleep(delay);
    }
  }

  throw lastError;
}

export function calculateBackoffDelay(
  attemptNumber: number,
  initialDelay: number = config.RETRY_INITIAL_DELAY_MS,
  multiplier: number = config.RETRY_BACKOFF_MULTIPLIER,
  maxDelay: number = config.RETRY_MAX_DELAY_MS,
  jitter: boolean = true
): number {
  const baseDelay = Math.min(initialDelay * Math.pow(multiplier, attemptNumber - 1), maxDelay);
  return jitter ? baseDelay * (0.5 + Math.random() * 0.5) : baseDelay;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isRetryableError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const retryableMessages = [
    'ECONNREFUSED',
    'ETIMEDOUT',
    'ENOTFOUND',
    'ENETUNREACH',
    'EAI_AGAIN',
    'ECONNRESET',
    'EPIPE',
    'timeout',
    'timed out',
  ];

  return retryableMessages.some((msg) =>
    error.message.toLowerCase().includes(msg.toLowerCase())
  );
}
