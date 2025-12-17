import { kafkaClient } from '../../config/kafka';
import { config } from '../../config/env';
import { Logger } from '../../config/logger';
import { notificationService } from '../../services/notification-service';
import { NotificationIntent } from '../../types';
import { kafkaEventProcessor } from '../processors/event-processor';
import { KafkaEventPayload } from '../../types/kafka-events';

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
      this.logger.info('Starting Kafka consumer', {
        topic: config.KAFKA_TOPIC,
        groupId: config.KAFKA_GROUP_ID,
      });

      const consumer = await kafkaClient.createConsumer(config.KAFKA_GROUP_ID);

      await consumer.subscribe({
        topic: config.KAFKA_TOPIC,
        fromBeginning: false,
      });

      this.logger.info('Subscribed to Kafka topic', {
        topic: config.KAFKA_TOPIC,
      });

      await consumer.run({
        eachMessage: async ({ topic, partition, message }) => {
          this.logger.info('Received Kafka message', {
            topic,
            partition,
            offset: message.offset,
          });

          try {
            if (!message.value) {
              this.logger.warn('Message has no value', { topic, partition });
              return;
            }

            const payload = JSON.parse(message.value.toString());

            this.logger.info('Parsed message payload', {
              hasEvent: !!payload.event,
              eventType: payload.event,
            });

            // Check if this is a Kafka event with event type
            if (this.isKafkaEvent(payload)) {
              this.logger.info('Processing Kafka event', {
                event: payload.event,
              });

              await kafkaEventProcessor.processEvent(payload as KafkaEventPayload);

              this.logger.info('Kafka event processed successfully', {
                event: payload.event,
              });
            } else {
              // Handle as NotificationIntent
              const intent: NotificationIntent = payload;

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
            }
          } catch (error) {
            this.logger.error('Failed to process message', {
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

  private isKafkaEvent(payload: any): boolean {
    return payload && typeof payload.event === 'string' && payload.data !== undefined;
  }

  async stop(): Promise<void> {
    this.isRunning = false;
    this.logger.info('Notification intent consumer stopped');
  }
}

export const notificationIntentConsumer = new NotificationIntentConsumer();
