import { createHash } from 'crypto';
import { redisClient } from '../config/redis';
import { prisma } from '../config/database';
import { config } from '../config/env';
import { logger } from '../config/logger';

export function generateIdempotencyKey(data: unknown): string {
  const hash = createHash('sha256');
  hash.update(JSON.stringify(data));
  return hash.digest('hex');
}

export async function checkIdempotency(idempotencyKey: string): Promise<boolean> {
  try {
    if (redisClient.isOpen) {
      const exists = await redisClient.exists(`idempotency:${idempotencyKey}`);
      if (exists) {
        return false;
      }
    }

    const record = await prisma.idempotencyRecord.findUnique({
      where: { idempotencyKey },
    });

    if (record && record.expiresAt > new Date()) {
      return false;
    }

    return true;
  } catch (error) {
    logger.error('Idempotency check failed', {
      error: error instanceof Error ? error.message : 'Unknown error',
      idempotencyKey,
    });
    return true;
  }
}

export async function recordIdempotency(
  idempotencyKey: string,
  requestHash: string,
  response?: unknown,
  statusCode?: number
): Promise<void> {
  try {
    const expiresAt = new Date(Date.now() + config.IDEMPOTENCY_WINDOW_SECONDS * 1000);

    if (redisClient.isOpen) {
      await redisClient.setEx(`idempotency:${idempotencyKey}`, config.IDEMPOTENCY_WINDOW_SECONDS, requestHash);
    }

    await prisma.idempotencyRecord.create({
      data: {
        idempotencyKey,
        requestHash,
        response: response as object,
        statusCode,
        expiresAt,
      },
    });

    logger.debug('Idempotency recorded', { idempotencyKey });
  } catch (error) {
    logger.error('Failed to record idempotency', {
      error: error instanceof Error ? error.message : 'Unknown error',
      idempotencyKey,
    });
  }
}

export async function getIdempotentResponse(
  idempotencyKey: string
): Promise<{ response?: unknown; statusCode?: number } | null> {
  try {
    const record = await prisma.idempotencyRecord.findUnique({
      where: { idempotencyKey },
    });

    if (record && record.expiresAt > new Date()) {
      return {
        response: record.response,
        statusCode: record.statusCode || undefined,
      };
    }

    return null;
  } catch (error) {
    logger.error('Failed to get idempotent response', {
      error: error instanceof Error ? error.message : 'Unknown error',
      idempotencyKey,
    });
    return null;
  }
}
