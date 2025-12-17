import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'staging', 'production']).default('development'),
  PORT: z.string().transform(Number).default('3000'),

  // Database
  DATABASE_URL: z.string().url(),
  DB_POOL_MIN: z.string().transform(Number).default('2'),
  DB_POOL_MAX: z.string().transform(Number).default('10'),

  // Redis
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.string().transform(Number).default('6379'),
  REDIS_PASSWORD: z.string().optional(),
  REDIS_DB: z.string().transform(Number).default('0'),
  REDIS_KEY_PREFIX: z.string().default('wasaa:notification:'),
  REDIS_TTL: z.string().transform(Number).default('300'),

  // Kafka
  KAFKA_ENABLED: z.string().transform((val) => val === 'true').default('true'),
  KAFKA_BROKERS: z.string(),
  KAFKA_HOST: z.string(),
  KAFKA_CLIENT_ID: z.string().default('wasaa-notification-service'),
  KAFKA_GROUP_ID: z.string().default('notification_service_group'),
  KAFKA_TOPIC: z.string().default('EVENT_STREAM'),

  // Kafka Topics
  KAFKA_TOPIC_NOTIFICATION_INTENT: z.string().default('notification.intent.v1'),
  KAFKA_TOPIC_NOTIFICATION_DISPATCH: z.string().default('notification.dispatch.v1'),
  KAFKA_TOPIC_NOTIFICATION_RETRY: z.string().default('notification.retry.v1'),
  KAFKA_TOPIC_NOTIFICATION_DLQ: z.string().default('notification.dlq.v1'),
  KAFKA_TOPIC_NOTIFICATION_OUTCOME: z.string().default('notification.outcome.v1'),
  KAFKA_AUDIT_TOPIC: z.string().default('AUDIT_TRAIL'),
  KAFKA_ALERTS_TOPIC: z.string().default('NOTIFICATION_ALERTS'),

  // Authentication
  // API_KEY is optional since we use pass-through authentication
  // It's kept for backward compatibility and internal use (e.g., Kafka)
  API_KEY: z.string().optional(),
  JWT_SECRET: z.string(),
  JWT_EXPIRY: z.string().default('1h'),

  // User Service
  USER_SERVICE_URL: z.string().url(),
  CONTACT_SERVICE_URL: z.string().url().optional(),
  PROFILE_SERVICE_URL: z.string().url().optional(),

  // WebSocket
  WHITELISTED_DOMAINS: z.string().optional(),

  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: z.string().transform(Number).default('60000'),
  RATE_LIMIT_MAX_REQUESTS: z.string().transform(Number).default('100'),

  // Retry Configuration
  MAX_RETRY_ATTEMPTS: z.string().transform(Number).default('3'),
  RETRY_INITIAL_DELAY_MS: z.string().transform(Number).default('1000'),
  RETRY_BACKOFF_MULTIPLIER: z.string().transform(Number).default('2'),
  RETRY_MAX_DELAY_MS: z.string().transform(Number).default('30000'),

  // Provider Configuration
  PROVIDER_TIMEOUT_MS: z.string().transform(Number).default('10000'),
  PROVIDER_CIRCUIT_BREAKER_THRESHOLD: z.string().transform(Number).default('5'),
  PROVIDER_CIRCUIT_BREAKER_TIMEOUT_MS: z.string().transform(Number).default('60000'),

  // Notification Providers
  SMS_PROVIDER: z.string().default('twilio'),
  SMS_PROVIDER_API_KEY: z.string().optional(),
  SMS_PROVIDER_API_SECRET: z.string().optional(),
  SMS_PROVIDER_PHONE_NUMBER: z.string().optional(),

  // Bonga SMS Configuration
  BONGA_SMS_URL: z.string().optional(),
  BONGA_CLIENT_ID: z.string().optional(),
  BONGA_API_KEY: z.string().optional(),
  BONGA_API_SECRET: z.string().optional(),
  BONGA_SERVICE_ID: z.string().optional(),

  EMAIL_PROVIDER: z.string().default('sendgrid'),
  EMAIL_PROVIDER_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().email().default('notifications@wasaacity.com'),
  EMAIL_FROM_NAME: z.string().optional(),

  // Brevo (formerly Sendinblue) Configuration
  BREVO_API_KEY: z.string().optional(),
  BREVO_FROM_EMAIL: z.string().email().optional(),

  // Mailgun Configuration
  MAILGUN_API_KEY: z.string().optional(),
  MAILGUN_DOMAIN: z.string().optional(),
  MAILGUN_FROM_EMAIL: z.string().email().optional(),
  MAILGUN_BASE_URL: z.string().optional(),

  PUSH_PROVIDER: z.string().default('fcm'),
  PUSH_PROVIDER_API_KEY: z.string().optional(),
  PUSH_PROVIDER_SERVER_KEY: z.string().optional(),
  PUSH_PROVIDER_SENDER_ID: z.string().optional(),

  // Encryption
  ENCRYPTION_KEY_V1: z.string().optional(),
  ENCRYPTION_KEY_V2: z.string().optional(),
  ACTIVE_KEY_VERSION: z.string().default('v1'),

  // Observability
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug', 'verbose']).default('info'),
  LOG_FORMAT: z.enum(['json', 'simple']).default('json'),

  // Performance
  IDEMPOTENCY_WINDOW_SECONDS: z.string().transform(Number).default('86400'),
  CACHE_PREFERENCE_TTL_SECONDS: z.string().transform(Number).default('300'),

  // Feature Flags
  ENABLE_SMS_CHANNEL: z.string().transform((val) => val === 'true').default('true'),
  ENABLE_EMAIL_CHANNEL: z.string().transform((val) => val === 'true').default('true'),
  ENABLE_PUSH_CHANNEL: z.string().transform((val) => val === 'true').default('true'),
  ENABLE_IN_APP_CHANNEL: z.string().transform((val) => val === 'true').default('true'),
  ENABLE_WEBHOOK_CHANNEL: z.string().transform((val) => val === 'true').default('true'),
});

type EnvConfig = z.infer<typeof envSchema>;

function validateEnv(): EnvConfig {
  try {
    return envSchema.parse(process.env);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const missingVars = error.errors.map((err) => `${err.path.join('.')}: ${err.message}`).join('\n');
      throw new Error(`Environment validation failed:\n${missingVars}`);
    }
    throw error;
  }
}

export const config = validateEnv();

export default config;
