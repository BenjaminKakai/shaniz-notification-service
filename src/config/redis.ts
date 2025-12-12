import Redis, { RedisOptions } from 'ioredis';
import { config } from './env';
import { logger } from './logger';

const redisConfig: RedisOptions = {
  host: config.REDIS_HOST,
  port: config.REDIS_PORT,
  password: config.REDIS_PASSWORD,
  db: config.REDIS_DB,
  keyPrefix: config.REDIS_KEY_PREFIX,
  retryStrategy: (times: number) => {
    const delay = Math.min(times * 50, 2000);
    logger.warn(`Redis connection retry attempt ${times}, waiting ${delay}ms`);
    return delay;
  },
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  lazyConnect: true,
};

class RedisClient {
  private client: Redis;
  private isConnected: boolean = false;

  constructor() {
    this.client = new Redis(redisConfig);
    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.client.on('connect', () => {
      logger.info('Redis client connecting...');
    });

    this.client.on('ready', () => {
      this.isConnected = true;
      logger.info('Redis client connected and ready');
    });

    this.client.on('error', (error: Error) => {
      logger.error('Redis client error', { error: error.message });
    });

    this.client.on('close', () => {
      this.isConnected = false;
      logger.warn('Redis connection closed');
    });

    this.client.on('reconnecting', () => {
      logger.info('Redis client reconnecting...');
    });
  }

  async connect(): Promise<void> {
    try {
      await this.client.connect();
      logger.info('Redis connected successfully');
    } catch (error) {
      logger.error('Failed to connect to Redis', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    try {
      await this.client.quit();
      logger.info('Redis disconnected successfully');
    } catch (error) {
      logger.error('Failed to disconnect from Redis', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  get isOpen(): boolean {
    return this.isConnected && this.client.status === 'ready';
  }

  getClient(): Redis {
    return this.client;
  }

  async get(key: string): Promise<string | null> {
    if (!this.isOpen) {
      logger.warn('Redis not connected, skipping GET operation', { key });
      return null;
    }
    return this.client.get(key);
  }

  async set(key: string, value: string, ttl?: number): Promise<'OK' | null> {
    if (!this.isOpen) {
      logger.warn('Redis not connected, skipping SET operation', { key });
      return null;
    }
    if (ttl) {
      return this.client.setex(key, ttl, value);
    }
    return this.client.set(key, value);
  }

  async setEx(key: string, seconds: number, value: string): Promise<'OK' | null> {
    if (!this.isOpen) {
      logger.warn('Redis not connected, skipping SETEX operation', { key });
      return null;
    }
    return this.client.setex(key, seconds, value);
  }

  async del(key: string): Promise<number> {
    if (!this.isOpen) {
      logger.warn('Redis not connected, skipping DEL operation', { key });
      return 0;
    }
    return this.client.del(key);
  }

  async exists(key: string): Promise<number> {
    if (!this.isOpen) {
      logger.warn('Redis not connected, skipping EXISTS operation', { key });
      return 0;
    }
    return this.client.exists(key);
  }

  async expire(key: string, seconds: number): Promise<number> {
    if (!this.isOpen) {
      logger.warn('Redis not connected, skipping EXPIRE operation', { key });
      return 0;
    }
    return this.client.expire(key, seconds);
  }

  async incr(key: string): Promise<number> {
    if (!this.isOpen) {
      logger.warn('Redis not connected, skipping INCR operation', { key });
      return 0;
    }
    return this.client.incr(key);
  }

  async decr(key: string): Promise<number> {
    if (!this.isOpen) {
      logger.warn('Redis not connected, skipping DECR operation', { key });
      return 0;
    }
    return this.client.decr(key);
  }

  async hget(key: string, field: string): Promise<string | null> {
    if (!this.isOpen) {
      logger.warn('Redis not connected, skipping HGET operation', { key, field });
      return null;
    }
    return this.client.hget(key, field);
  }

  async hset(key: string, field: string, value: string): Promise<number> {
    if (!this.isOpen) {
      logger.warn('Redis not connected, skipping HSET operation', { key, field });
      return 0;
    }
    return this.client.hset(key, field, value);
  }

  async hgetall(key: string): Promise<Record<string, string>> {
    if (!this.isOpen) {
      logger.warn('Redis not connected, skipping HGETALL operation', { key });
      return {};
    }
    return this.client.hgetall(key);
  }

  async flushdb(): Promise<'OK'> {
    if (!this.isOpen) {
      throw new Error('Redis not connected');
    }
    return this.client.flushdb();
  }
}

export const redisClient = new RedisClient();
export default redisClient;
