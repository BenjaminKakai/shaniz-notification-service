export class BaseError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number = 500, isOperational: boolean = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    Error.captureStackTrace(this, this.constructor);
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ValidationError extends BaseError {
  constructor(message: string = 'Validation failed') {
    super(message, 400);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends BaseError {
  constructor(message: string = 'Resource not found') {
    super(message, 404);
    this.name = 'NotFoundError';
  }
}

export class UnauthorizedError extends BaseError {
  constructor(message: string = 'Unauthorized access') {
    super(message, 401);
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends BaseError {
  constructor(message: string = 'Access forbidden') {
    super(message, 403);
    this.name = 'ForbiddenError';
  }
}

export class ConflictError extends BaseError {
  constructor(message: string = 'Resource conflict') {
    super(message, 409);
    this.name = 'ConflictError';
  }
}

export class ServiceUnavailableError extends BaseError {
  constructor(message: string = 'Service temporarily unavailable') {
    super(message, 503);
    this.name = 'ServiceUnavailableError';
  }
}

export class DatabaseError extends BaseError {
  constructor(message: string = 'Database operation failed') {
    super(message, 500);
    this.name = 'DatabaseError';
  }
}

export class CacheError extends BaseError {
  constructor(message: string = 'Cache operation failed') {
    super(message, 500);
    this.name = 'CacheError';
  }
}

export class KafkaError extends BaseError {
  constructor(message: string = 'Kafka operation failed') {
    super(message, 500);
    this.name = 'KafkaError';
  }
}

export class ProviderError extends BaseError {
  constructor(message: string = 'Provider operation failed') {
    super(message, 502);
    this.name = 'ProviderError';
  }
}

export class TemplateError extends BaseError {
  constructor(message: string = 'Template operation failed') {
    super(message, 500);
    this.name = 'TemplateError';
  }
}

export class IdempotencyError extends BaseError {
  constructor(message: string = 'Duplicate request detected') {
    super(message, 409);
    this.name = 'IdempotencyError';
  }
}

export class CircuitBreakerError extends BaseError {
  constructor(message: string = 'Circuit breaker is open') {
    super(message, 503);
    this.name = 'CircuitBreakerError';
  }
}

export class RateLimitError extends BaseError {
  constructor(message: string = 'Rate limit exceeded') {
    super(message, 429);
    this.name = 'RateLimitError';
  }
}

export class BadRequestError extends BaseError {
  constructor(message: string = 'Bad request') {
    super(message, 400);
    this.name = 'BadRequestError';
  }
}

export class TimeoutError extends BaseError {
  constructor(message: string = 'Operation timed out') {
    super(message, 408);
    this.name = 'TimeoutError';
  }
}
