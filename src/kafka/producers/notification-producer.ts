import { kafkaClient, KafkaTopics } from '../../config/kafka';
import { Logger } from '../../config/logger';
import { NotificationIntent } from '../../types';

export class NotificationProducer {
  private logger: Logger;

  constructor() {
    this.logger = new Logger({ module: 'NotificationProducer' });
  }

  async publishNotificationIntent(intent: NotificationIntent): Promise<void> {
    try {
      const producer = await kafkaClient.getProducer();

      await producer.send({
        topic: KafkaTopics.NOTIFICATION_INTENT,
        messages: [
          {
            key: intent.notificationId || intent.eventId,
            value: JSON.stringify(intent),
            headers: {
              eventType: 'notification.intent',
              version: '1',
              timestamp: new Date().toISOString(),
            },
          },
        ],
      });

      this.logger.info('Notification intent published', {
        notificationId: intent.notificationId,
        type: intent.type,
      });
    } catch (error) {
      this.logger.error('Failed to publish notification intent', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async publishOutcome(outcome: {
    notificationId: string;
    channel: string;
    status: string;
    timestamp: Date;
  }): Promise<void> {
    try {
      const producer = await kafkaClient.getProducer();

      await producer.send({
        topic: KafkaTopics.NOTIFICATION_OUTCOME,
        messages: [
          {
            key: outcome.notificationId,
            value: JSON.stringify(outcome),
          },
        ],
      });

      this.logger.debug('Outcome published', { notificationId: outcome.notificationId });
    } catch (error) {
      this.logger.error('Failed to publish outcome', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }
}

export const notificationProducer = new NotificationProducer();
