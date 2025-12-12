import { Request, Response, NextFunction } from 'express';
import { BaseError } from '../exceptions';
import { logger } from '../config/logger';
import { config } from '../config/env';

export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction): void => {
  if (res.headersSent) {
    return next(err);
  }

  const correlationId = (req.headers['x-correlation-id'] as string) || 'unknown';

  if (err instanceof BaseError) {
    logger.error('Operational error', {
      name: err.name,
      message: err.message,
      statusCode: err.statusCode,
      stack: config.NODE_ENV === 'development' ? err.stack : undefined,
      correlationId,
      path: req.path,
      method: req.method,
    });

    res.status(err.statusCode).json({
      error: err.name,
      message: err.message,
      correlationId,
      timestamp: new Date().toISOString(),
    });
    return;
  }

  logger.error('Unexpected error', {
    name: err.name,
    message: err.message,
    stack: err.stack,
    correlationId,
    path: req.path,
    method: req.method,
  });

  res.status(500).json({
    error: 'InternalServerError',
    message: config.NODE_ENV === 'production' ? 'An unexpected error occurred' : err.message,
    correlationId,
    timestamp: new Date().toISOString(),
  });
};

export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    error: 'NotFound',
    message: `Route ${req.method} ${req.path} not found`,
    timestamp: new Date().toISOString(),
  });
};
