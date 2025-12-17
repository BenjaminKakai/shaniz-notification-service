import { NotificationType, NotificationPriority, ChannelType, NotificationStatus, DeliveryStatus } from '@prisma/client';

export {
  NotificationType,
  NotificationPriority,
  ChannelType,
  NotificationStatus,
  DeliveryStatus,
} from '@prisma/client';

export interface NotificationIntent {
  eventId: string;
  notificationId?: string;
  type: NotificationType;
  target: NotificationTarget;
  priority: NotificationPriority;
  payload: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  timestamp: Date;
  idempotencyKey?: string;
  channels?: ChannelType[];
  templateId?: string;
  scheduledAt?: Date;
}

export interface NotificationTarget {
  userId?: string;
  audience?: {
    userIds?: string[];
    segment?: string;
    filters?: Record<string, unknown>;
  };
}

export interface NotificationJob {
  notificationId: string;
  intent: NotificationIntent;
  state: NotificationJobState;
  deliveryPlan: DeliveryPlan;
  createdAt: Date;
  updatedAt: Date;
}

export interface NotificationJobState {
  status: NotificationStatus;
  currentStep: string;
  completedSteps: string[];
  failedSteps: string[];
  retryCount: number;
  lastError?: string;
}

export interface DeliveryPlan {
  channels: ChannelDeliveryPlan[];
  priority: NotificationPriority;
  scheduledAt?: Date;
}

export interface ChannelDeliveryPlan {
  channel: ChannelType;
  provider: string;
  enabled: boolean;
  order: number;
  fallbacks?: string[];
}

export interface RenderedMessage {
  channel: ChannelType;
  content: ChannelContent;
}

export interface ChannelContent {
  sms?: {
    body: string;
    from?: string;
  };
  email?: {
    subject: string;
    body: string;
    from: string;
    html?: string;
  };
  push?: {
    title: string;
    body: string;
    data?: Record<string, unknown>;
    icon?: string;
    image?: string;
  };
  inApp?: {
    title: string;
    body: string;
    data?: Record<string, unknown>;
    actionUrl?: string;
  };
  webhook?: {
    url: string;
    method: string;
    headers?: Record<string, string>;
    body: Record<string, unknown>;
  };
}

export interface ProviderConfig {
  provider: string;
  isEnabled: boolean;
  config: Record<string, unknown>;
  credentials?: Record<string, unknown>;
}

export interface ProviderResponse {
  success: boolean;
  messageId?: string;
  statusCode?: number;
  message?: string;
  error?: string;
  metadata?: Record<string, unknown>;
}

export interface ChannelRequest {
  notificationId: string;
  channel: ChannelType;
  provider: string;
  content: ChannelContent;
  target: string | string[];
  metadata?: Record<string, unknown>;
}

export interface RetryPolicy {
  maxAttempts: number;
  initialDelay: number;
  backoffMultiplier: number;
  maxDelay: number;
  retryableErrors: string[];
}

export interface RetryAttempt {
  notificationId: string;
  channel: ChannelType;
  attemptNumber: number;
  scheduledFor: Date;
  payload: Record<string, unknown>;
}

export interface DeadLetterEvent {
  notificationId: string;
  channel?: ChannelType;
  originalPayload: Record<string, unknown>;
  failureReason: string;
  errorCode?: string;
  attemptCount: number;
  timestamp: Date;
}

export interface DeliveryOutcome {
  notificationId: string;
  channel: ChannelType;
  provider: string;
  status: DeliveryStatus;
  messageId?: string;
  attemptCount: number;
  failureReason?: string;
  errorCode?: string;
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

export interface UserPreference {
  userId: string;
  channels: ChannelPreferences;
  quietHours?: QuietHours;
  frequencyLimits?: FrequencyLimits;
  typePreferences?: Record<NotificationType, ChannelPreferences>;
}

export interface ChannelPreferences {
  sms: boolean;
  email: boolean;
  push: boolean;
  inApp: boolean;
  webhook: boolean;
}

export interface QuietHours {
  enabled: boolean;
  start: string;
  end: string;
  timezone: string;
}

export interface FrequencyLimits {
  maxPerHour: number;
  maxPerDay: number;
}

export interface IdempotencyRecord {
  key: string;
  requestHash: string;
  response?: unknown;
  statusCode?: number;
  expiresAt: Date;
}

export interface CircuitBreakerState {
  isOpen: boolean;
  failureCount: number;
  lastFailureAt?: Date;
  openUntil?: Date;
}

export interface AuditLogEntry {
  action: string;
  actor?: string;
  actorType?: 'SYSTEM' | 'SERVICE' | 'USER';
  notificationId?: string;
  details?: Record<string, unknown>;
  correlationId?: string;
  timestamp: Date;
}

export interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: Date;
  services: {
    database: ServiceHealth;
    redis: ServiceHealth;
    kafka: ServiceHealth;
  };
  version: string;
}

export interface ServiceHealth {
  status: 'up' | 'down' | 'degraded';
  latency?: number;
  message?: string;
}

export interface EventMetadata {
  correlationId: string;
  timestamp: Date;
  source: string;
  version: string;
}

export * from './kafka-events';
