import { prisma } from '../config/database';
import { UserPreference, Prisma } from '@prisma/client';
import { logger } from '../config/logger';
import { redisClient } from '../config/redis';
import { config } from '../config/env';

export class UserPreferenceRepository {
  private getCacheKey(userId: string): string {
    return `user:preference:${userId}`;
  }

  async create(data: Prisma.UserPreferenceCreateInput): Promise<UserPreference> {
    try {
      const preference = await prisma.userPreference.create({ data });
      await this.invalidateCache(preference.userId);
      return preference;
    } catch (error) {
      logger.error('Failed to create user preference', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async findByUserId(userId: string): Promise<UserPreference | null> {
    try {
      const cacheKey = this.getCacheKey(userId);

      if (redisClient.isOpen) {
        const cached = await redisClient.get(cacheKey);
        if (cached) {
          return JSON.parse(cached) as UserPreference;
        }
      }

      const preference = await prisma.userPreference.findUnique({
        where: { userId },
      });

      if (preference && redisClient.isOpen) {
        await redisClient.setEx(cacheKey, config.CACHE_PREFERENCE_TTL_SECONDS, JSON.stringify(preference));
      }

      return preference;
    } catch (error) {
      logger.error('Failed to find user preference', {
        userId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async upsert(userId: string, data: Prisma.UserPreferenceUpdateInput): Promise<UserPreference> {
    try {
      const preference = await prisma.userPreference.upsert({
        where: { userId },
        update: data,
        create: {
          userId,
          ...data,
        } as Prisma.UserPreferenceCreateInput,
      });

      await this.invalidateCache(userId);
      return preference;
    } catch (error) {
      logger.error('Failed to upsert user preference', {
        userId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async update(userId: string, data: Prisma.UserPreferenceUpdateInput): Promise<UserPreference> {
    try {
      const preference = await prisma.userPreference.update({
        where: { userId },
        data,
      });

      await this.invalidateCache(userId);
      return preference;
    } catch (error) {
      logger.error('Failed to update user preference', {
        userId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async delete(userId: string): Promise<void> {
    try {
      await prisma.userPreference.delete({
        where: { userId },
      });

      await this.invalidateCache(userId);
    } catch (error) {
      logger.error('Failed to delete user preference', {
        userId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  private async invalidateCache(userId: string): Promise<void> {
    if (redisClient.isOpen) {
      const cacheKey = this.getCacheKey(userId);
      await redisClient.del(cacheKey);
    }
  }
}

export const userPreferenceRepository = new UserPreferenceRepository();
