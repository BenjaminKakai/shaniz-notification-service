import rateLimit from 'express-rate-limit';
import { redisClient } from '../config/redis';
import { config } from '../config/env';
import { RateLimitError } from '../exceptions';

export const createRateLimiter = (windowMs?: number, max?: number) => {
  return rateLimit({
    windowMs: windowMs || config.RATE_LIMIT_WINDOW_MS,
    max: max || config.RATE_LIMIT_MAX_REQUESTS,
    message: 'Too many requests from this IP, please try again later',
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, _res) => {
      throw new RateLimitError('Rate limit exceeded. Please try again later.');
    },
  });
};

export const apiRateLimiter = createRateLimiter();

export async function checkUserRateLimit(userId: string, maxPerHour: number = 100): Promise<boolean> {
  if (!redisClient.isOpen) {
    return true;
  }

  const key = `rate_limit:user:${userId}:hour`;
  const current = await redisClient.incr(key);

  if (current === 1) {
    await redisClient.expire(key, 3600);
  }

  return current <= maxPerHour;
}

export async function checkProviderRateLimit(provider: string, maxPerMinute: number = 100): Promise<boolean> {
  if (!redisClient.isOpen) {
    return true;
  }

  const key = `rate_limit:provider:${provider}:minute`;
  const current = await redisClient.incr(key);

  if (current === 1) {
    await redisClient.expire(key, 60);
  }

  return current <= maxPerMinute;
}
