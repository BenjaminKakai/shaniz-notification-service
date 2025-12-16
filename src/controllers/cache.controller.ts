import { Request, Response, NextFunction } from 'express';
import { redisClient } from '../config/redis';
import { logger } from '../config/logger';

export class CacheController {
  async resetCache(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!redisClient.isOpen) {
        res.status(503).json({
          message: 'Redis is not available',
          success: false,
        });
        return;
      }

      // Get keys count before flushing
      const client = redisClient.getClient();
      const keys = await client.keys('*');
      const keysCount = keys.length;

      // Flush the entire database
      await redisClient.flushdb();

      logger.info('Cache cleared successfully', {
        triggeredBy: (req as any).user?.id || 'system',
        keysCleared: keysCount,
      });

      res.status(200).json({
        message: 'Cache cleared successfully',
        success: true,
        keysCleared: keysCount,
      });
    } catch (error) {
      logger.error('Failed to reset cache', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      next(error);
    }
  }

  async getCacheStats(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!redisClient.isOpen) {
        res.status(503).json({
          message: 'Redis is not available',
          success: false,
        });
        return;
      }

      const client = redisClient.getClient();
      const keys = await client.keys('*');
      const dbSize = await client.dbsize();

      res.status(200).json({
        success: true,
        stats: {
          connected: redisClient.isOpen,
          totalKeys: keys.length,
          dbSize,
        },
      });
    } catch (error) {
      logger.error('Failed to get cache stats', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      next(error);
    }
  }
}

export const cacheController = new CacheController();
