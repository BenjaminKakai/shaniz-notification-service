import { CircuitBreakerError } from '../exceptions';
import { logger } from '../config/logger';
import { config } from '../config/env';

export class CircuitBreaker {
  private failureCount: number = 0;
  private lastFailureTime: number | null = null;
  private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';
  private readonly threshold: number;
  private readonly timeout: number;

  constructor(private name: string, threshold?: number, timeout?: number) {
    this.threshold = threshold || config.PROVIDER_CIRCUIT_BREAKER_THRESHOLD;
    this.timeout = timeout || config.PROVIDER_CIRCUIT_BREAKER_TIMEOUT_MS;
  }

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === 'OPEN') {
      if (this.shouldAttemptReset()) {
        this.state = 'HALF_OPEN';
        logger.info(`Circuit breaker entering HALF_OPEN state`, { name: this.name });
      } else {
        throw new CircuitBreakerError(`Circuit breaker is OPEN for ${this.name}`);
      }
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private onSuccess(): void {
    this.failureCount = 0;
    this.lastFailureTime = null;
    if (this.state === 'HALF_OPEN') {
      this.state = 'CLOSED';
      logger.info(`Circuit breaker reset to CLOSED`, { name: this.name });
    }
  }

  private onFailure(): void {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (this.failureCount >= this.threshold) {
      this.state = 'OPEN';
      logger.warn(`Circuit breaker opened`, {
        name: this.name,
        failureCount: this.failureCount,
      });
    }
  }

  private shouldAttemptReset(): boolean {
    if (!this.lastFailureTime) {
      return false;
    }
    return Date.now() - this.lastFailureTime >= this.timeout;
  }

  getState(): string {
    return this.state;
  }

  reset(): void {
    this.failureCount = 0;
    this.lastFailureTime = null;
    this.state = 'CLOSED';
    logger.info(`Circuit breaker manually reset`, { name: this.name });
  }
}
