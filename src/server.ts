import { Express } from 'express';
import { Server } from 'http';
import { logger } from './config/logger';
import { connectDatabase, disconnectDatabase } from './config/database';
import { redisClient } from './config/redis';
import { kafkaClient } from './config/kafka';
import { config } from './config/env';
import { initializeWebSocket } from './websocket/gateway';
import { birthdayScheduler } from './schedulers/birthday-scheduler';
import { notificationIntentConsumer } from './kafka/consumers/notification-intent-consumer';

export class AppServer {
  private server: Server | null = null;
  private isShuttingDown = false;

  async start(app: Express): Promise<Server> {
    try {
      await connectDatabase();
      logger.info('Database connection established');

      await redisClient.connect();
      logger.info('Redis connection established');

      if (config.KAFKA_ENABLED) {
        logger.info('Kafka is enabled, initializing...');

        // Start Kafka consumer for notification intents and events
        await notificationIntentConsumer.start();
        logger.info('Kafka notification intent consumer started');
      }

      const port = config.PORT;
      this.server = app.listen(port, () => {
        logger.info(`Server started on port ${port}`, {
          environment: config.NODE_ENV,
          port,
        });
      });

      // Initialize WebSocket server
      initializeWebSocket(this.server);
      logger.info('WebSocket server initialized');

      // Start birthday notification scheduler
      birthdayScheduler.start();
      logger.info('Birthday notification scheduler started');

      this.setupGracefulShutdown();

      return this.server;
    } catch (error) {
      logger.error('Failed to start server', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  private setupGracefulShutdown(): void {
    const shutdown = async (signal: string): Promise<void> => {
      if (this.isShuttingDown) {
        return;
      }

      this.isShuttingDown = true;
      logger.info(`Received ${signal}, starting graceful shutdown...`);

      if (this.server) {
        this.server.close(async () => {
          logger.info('HTTP server closed');

          try {
            birthdayScheduler.stop();
            logger.info('Birthday scheduler stopped');

            if (config.KAFKA_ENABLED) {
              await notificationIntentConsumer.stop();
              logger.info('Kafka consumer stopped');
            }

            await kafkaClient.disconnect();
            logger.info('Kafka disconnected');

            await redisClient.disconnect();
            logger.info('Redis disconnected');

            await disconnectDatabase();
            logger.info('Database disconnected');

            logger.info('Graceful shutdown completed');
            process.exit(0);
          } catch (error) {
            logger.error('Error during shutdown', {
              error: error instanceof Error ? error.message : 'Unknown error',
            });
            process.exit(1);
          }
        });

        setTimeout(() => {
          logger.error('Forceful shutdown after timeout');
          process.exit(1);
        }, 30000);
      }
    };

    process.on('SIGTERM', () => void shutdown('SIGTERM'));
    process.on('SIGINT', () => void shutdown('SIGINT'));

    process.on('unhandledRejection', (reason: unknown) => {
      logger.error('Unhandled Promise Rejection', {
        reason: reason instanceof Error ? reason.message : String(reason),
      });
    });

    process.on('uncaughtException', (error: Error) => {
      logger.error('Uncaught Exception', {
        error: error.message,
        stack: error.stack,
      });
      void shutdown('uncaughtException');
    });
  }
}
