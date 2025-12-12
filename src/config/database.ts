import { PrismaClient } from '@prisma/client';
import { logger } from './logger';

const prismaClientSingleton = (): PrismaClient => {
  return new PrismaClient({
    log: [
      {
        emit: 'event',
        level: 'query',
      },
      {
        emit: 'event',
        level: 'error',
      },
      {
        emit: 'event',
        level: 'warn',
      },
    ],
  });
};

declare global {
  // eslint-disable-next-line no-var
  var prisma: undefined | ReturnType<typeof prismaClientSingleton>;
}

const prisma = globalThis.prisma ?? prismaClientSingleton();

if (process.env.NODE_ENV !== 'production') {
  globalThis.prisma = prisma;
}

prisma.$on('query' as never, (e: { query: string; duration: number }) => {
  logger.debug('Prisma Query', {
    query: e.query,
    duration: `${e.duration}ms`,
  });
});

prisma.$on('error' as never, (e: { target: string; message: string }) => {
  logger.error('Prisma Error', {
    target: e.target,
    message: e.message,
  });
});

prisma.$on('warn' as never, (e: { message: string }) => {
  logger.warn('Prisma Warning', {
    message: e.message,
  });
});

export async function connectDatabase(): Promise<void> {
  try {
    await prisma.$connect();
    logger.info('Database connected successfully');
  } catch (error) {
    logger.error('Failed to connect to database', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    throw error;
  }
}

export async function disconnectDatabase(): Promise<void> {
  try {
    await prisma.$disconnect();
    logger.info('Database disconnected successfully');
  } catch (error) {
    logger.error('Failed to disconnect from database', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}

export { prisma };
export default prisma;
