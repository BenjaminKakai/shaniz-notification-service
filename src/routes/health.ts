import { Router, Request, Response } from 'express';
import { prisma } from '../config/database';
import { redisClient } from '../config/redis';
import { config } from '../config/env';
import { logger } from '../config/logger';

const router = Router();

router.get('/health', async (_req: Request, res: Response): Promise<void> => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'wasaa-notification-service',
    version: '1.0.0',
  });
});

router.get('/ready', async (_req: Request, res: Response): Promise<void> => {
  const checks = {
    database: { status: 'unknown', latency: 0 },
    redis: { status: 'unknown', latency: 0 },
  };

  let isReady = true;

  try {
    const dbStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    checks.database = {
      status: 'up',
      latency: Date.now() - dbStart,
    };
  } catch (error) {
    checks.database = {
      status: 'down',
      latency: 0,
    };
    isReady = false;
    logger.error('Database health check failed', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }

  try {
    if (redisClient.isOpen) {
      const redisStart = Date.now();
      await redisClient.getClient().ping();
      checks.redis = {
        status: 'up',
        latency: Date.now() - redisStart,
      };
    } else {
      checks.redis = { status: 'down', latency: 0 };
      logger.warn('Redis is not connected');
    }
  } catch (error) {
    checks.redis = { status: 'down', latency: 0 };
    logger.error('Redis health check failed', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }

  const response = {
    status: isReady ? 'ready' : 'not_ready',
    timestamp: new Date().toISOString(),
    services: checks,
    version: '1.0.0',
    environment: config.NODE_ENV,
  };

  res.status(isReady ? 200 : 503).json(response);
});

router.get('/metrics', async (_req: Request, res: Response): Promise<void> => {
  res.status(200).json({
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    cpu: process.cpuUsage(),
    timestamp: new Date().toISOString(),
  });
});

export default router;
