import { Kafka, KafkaConfig, Producer, Consumer, Admin, logLevel } from 'kafkajs';
import { config } from './env';
import { logger } from './logger';

const brokers = config.KAFKA_BROKERS.split(',').map((broker) => broker.trim());

const kafkaConfig: KafkaConfig = {
  clientId: config.KAFKA_CLIENT_ID,
  brokers,
  logLevel: logLevel.ERROR,
  retry: {
    initialRetryTime: 100,
    retries: 8,
    maxRetryTime: 30000,
    multiplier: 2,
  },
  connectionTimeout: 10000,
  requestTimeout: 30000,
};

class KafkaClient {
  private kafka: Kafka;
  private producer: Producer | null = null;
  private consumers: Map<string, Consumer> = new Map();
  private admin: Admin | null = null;

  constructor() {
    this.kafka = new Kafka(kafkaConfig);
  }

  async getProducer(): Promise<Producer> {
    if (!this.producer) {
      this.producer = this.kafka.producer({
        allowAutoTopicCreation: false,
        transactionTimeout: 30000,
        idempotent: true,
        maxInFlightRequests: 5,
        retry: {
          initialRetryTime: 100,
          retries: 8,
        },
      });

      this.producer.on('producer.connect', () => {
        logger.info('Kafka producer connected');
      });

      this.producer.on('producer.disconnect', () => {
        logger.warn('Kafka producer disconnected');
      });

      await this.producer.connect();
    }
    return this.producer;
  }

  async createConsumer(groupId: string, _fromBeginning: boolean = false): Promise<Consumer> {
    const existingConsumer = this.consumers.get(groupId);
    if (existingConsumer) {
      return existingConsumer;
    }

    const consumer = this.kafka.consumer({
      groupId,
      sessionTimeout: 30000,
      heartbeatInterval: 3000,
      maxBytesPerPartition: 1048576,
      retry: {
        initialRetryTime: 100,
        retries: 8,
      },
    });

    consumer.on('consumer.connect', () => {
      logger.info(`Kafka consumer connected`, { groupId });
    });

    consumer.on('consumer.disconnect', () => {
      logger.warn(`Kafka consumer disconnected`, { groupId });
    });

    consumer.on('consumer.crash', (event: unknown) => {
      logger.error(`Kafka consumer crashed`, {
        groupId,
        error: String(event),
      });
    });

    await consumer.connect();
    this.consumers.set(groupId, consumer);

    return consumer;
  }

  async getAdmin(): Promise<Admin> {
    if (!this.admin) {
      this.admin = this.kafka.admin();
      await this.admin.connect();
      logger.info('Kafka admin connected');
    }
    return this.admin;
  }

  async createTopics(topics: Array<{ topic: string; numPartitions?: number; replicationFactor?: number }>): Promise<void> {
    const admin = await this.getAdmin();

    try {
      const existingTopics = await admin.listTopics();

      const topicsToCreate = topics.filter((t) => !existingTopics.includes(t.topic)).map((t) => ({
        topic: t.topic,
        numPartitions: t.numPartitions || 3,
        replicationFactor: t.replicationFactor || 1,
      }));

      if (topicsToCreate.length > 0) {
        await admin.createTopics({
          topics: topicsToCreate,
        });
        logger.info('Kafka topics created', {
          topics: topicsToCreate.map((t) => t.topic),
        });
      } else {
        logger.info('All Kafka topics already exist');
      }
    } catch (error) {
      logger.error('Failed to create Kafka topics', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    try {
      if (this.producer) {
        await this.producer.disconnect();
        this.producer = null;
      }

      for (const [groupId, consumer] of this.consumers.entries()) {
        await consumer.disconnect();
        this.consumers.delete(groupId);
      }

      if (this.admin) {
        await this.admin.disconnect();
        this.admin = null;
      }

      logger.info('Kafka client disconnected');
    } catch (error) {
      logger.error('Failed to disconnect Kafka client', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }
}

export const kafkaClient = new KafkaClient();

export const KafkaTopics = {
  NOTIFICATION_INTENT: config.KAFKA_TOPIC_NOTIFICATION_INTENT,
  NOTIFICATION_DISPATCH: config.KAFKA_TOPIC_NOTIFICATION_DISPATCH,
  NOTIFICATION_RETRY: config.KAFKA_TOPIC_NOTIFICATION_RETRY,
  NOTIFICATION_DLQ: config.KAFKA_TOPIC_NOTIFICATION_DLQ,
  NOTIFICATION_OUTCOME: config.KAFKA_TOPIC_NOTIFICATION_OUTCOME,
  AUDIT_TRAIL: config.KAFKA_AUDIT_TOPIC,
  ALERTS: config.KAFKA_ALERTS_TOPIC,
} as const;

export default kafkaClient;
