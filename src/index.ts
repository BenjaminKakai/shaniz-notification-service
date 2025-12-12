import { createApp } from './app';
import { AppServer } from './server';
import { logger } from './config/logger';

async function main(): Promise<void> {
  try {
    logger.info('Starting Wasaa Notification Service...');

    const app = createApp();
    const server = new AppServer();

    await server.start(app);

    logger.info('Wasaa Notification Service started successfully');
  } catch (error) {
    logger.error('Failed to start application', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    process.exit(1);
  }
}

void main();
