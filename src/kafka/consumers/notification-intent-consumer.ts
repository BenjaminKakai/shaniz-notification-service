import { kafkaClient, KafkaTopics } from '../../config/kafka';
import { Logger } from '../../config/logger';
import { notificationService } from '../../services/notification-service';
import { NotificationIntent } from '../../types';

export class NotificationIntentConsumer {
  private logger: Logger;
  private isRunning: boolean = false;

  constructor() {
    this.logger = new Logger({ module: 'NotificationIntentConsumer' });
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      this.logger.warn('Consumer already running');
      return;
    }

    try {
      const consumer = await kafkaClient.createConsumer('notification-intent-group');

      await consumer.subscribe({
        topic: KafkaTopics.NOTIFICATION_INTENT,
        fromBeginning: false,
      });

      await consumer.run({
        eachMessage: async ({ topic, partition, message }) => {
          try {
            if (!message.value) {
              return;
            }

            const intent: NotificationIntent = JSON.parse(message.value.toString());

            this.logger.info('Processing notification intent', {
              notificationId: intent.notificationId,
              type: intent.type,
            });

            await notificationService.createNotification({
              type: intent.type,
              userId: intent.target.userId,
              priority: intent.priority,
              payload: intent.payload,
              metadata: intent.metadata,
              channels: intent.channels,
              templateId: intent.templateId,
              scheduledAt: intent.scheduledAt,
            });

            this.logger.info('Notification intent processed successfully', {
              notificationId: intent.notificationId,
            });
          } catch (error) {
            this.logger.error('Failed to process notification intent', {
              error: error instanceof Error ? error.message : 'Unknown error',
              topic,
              partition,
            });
          }
        },
      });

      this.isRunning = true;
      this.logger.info('Notification intent consumer started');
    } catch (error) {
      this.logger.error('Failed to start notification intent consumer', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async stop(): Promise<void> {
    this.isRunning = false;
    this.logger.info('Notification intent consumer stopped');
  }
}

export const notificationIntentConsumer = new NotificationIntentConsumer();
