import { NotificationStatus, Prisma } from '@prisma/client';
import { notificationRepository } from '../../repositories/notification-repository';
import { deliveryRepository } from '../../repositories/delivery-repository';
import { auditRepository } from '../../repositories/audit-repository';
import { Logger } from '../../config/logger';
import { NotificationIntent, DeliveryOutcome } from '../../types';
import { v4 as uuidv4 } from 'uuid';

export class StateManager {
  private logger: Logger;

  constructor() {
    this.logger = new Logger({ module: 'StateManager' });
  }

  async createNotification(intent: NotificationIntent): Promise<string> {
    const notificationId = intent.notificationId || uuidv4();
    const idempotencyKey = intent.idempotencyKey || this.generateIdempotencyKey(intent);

    try {
      const existing = await notificationRepository.findByIdempotencyKey(idempotencyKey);
      if (existing) {
        this.logger.warn('Duplicate notification detected', { notificationId, idempotencyKey });
        return existing.notificationId;
      }

      const notification = await notificationRepository.create({
        notificationId,
        idempotencyKey,
        eventId: intent.eventId,
        type: intent.type,
        priority: intent.priority,
        status: NotificationStatus.PENDING,
        userId: intent.target.userId,
        targetAudience: intent.target.audience as Prisma.JsonObject,
        payload: intent.payload as Prisma.JsonObject,
        metadata: intent.metadata as Prisma.JsonObject,
        channels: intent.channels || [],
        ...(intent.templateId && { template: { connect: { id: intent.templateId } } }),
        scheduledAt: intent.scheduledAt,
        retryCount: 0,
      });

      await this.createAuditLog({
        action: 'NOTIFICATION_CREATED',
        notificationId: notification.notificationId,
        details: { type: intent.type, priority: intent.priority },
      });

      this.logger.info('Notification created', {
        notificationId: notification.notificationId,
        type: intent.type,
      });

      return notification.notificationId;
    } catch (error) {
      this.logger.error('Failed to create notification', {
        error: error instanceof Error ? error.message : 'Unknown error',
        intent,
      });
      throw error;
    }
  }

  async updateStatus(notificationId: string, status: NotificationStatus): Promise<void> {
    try {
      const notification = await notificationRepository.findByNotificationId(notificationId);
      if (!notification) {
        throw new Error(`Notification not found: ${notificationId}`);
      }

      await notificationRepository.updateStatus(notification.id, status);

      await this.createAuditLog({
        action: 'STATUS_UPDATED',
        notificationId,
        details: { oldStatus: notification.status, newStatus: status },
      });

      this.logger.info('Notification status updated', { notificationId, status });
    } catch (error) {
      this.logger.error('Failed to update notification status', {
        error: error instanceof Error ? error.message : 'Unknown error',
        notificationId,
        status,
      });
      throw error;
    }
  }

  async recordDeliveryOutcome(outcome: DeliveryOutcome): Promise<void> {
    try {
      const notification = await notificationRepository.findByNotificationId(outcome.notificationId);
      if (!notification) {
        throw new Error(`Notification not found: ${outcome.notificationId}`);
      }

      const existingRecord = await deliveryRepository.findByNotificationAndChannel(
        notification.id,
        outcome.channel
      );

      if (existingRecord) {
        await deliveryRepository.updateStatus(existingRecord.id, outcome.status, {
          providerMessageId: outcome.messageId,
          failureReason: outcome.failureReason,
          errorCode: outcome.errorCode,
        });
      } else {
        await deliveryRepository.create({
          notification: { connect: { id: notification.id } },
          channel: outcome.channel,
          provider: outcome.provider,
          status: outcome.status,
          providerMessageId: outcome.messageId,
          attemptCount: outcome.attemptCount,
          failureReason: outcome.failureReason,
          errorCode: outcome.errorCode,
        });
      }

      await this.updateNotificationStatusBasedOnDeliveries(notification.id);

      await this.createAuditLog({
        action: 'DELIVERY_OUTCOME_RECORDED',
        notificationId: outcome.notificationId,
        details: {
          channel: outcome.channel,
          status: outcome.status,
          provider: outcome.provider,
        },
      });

      this.logger.info('Delivery outcome recorded', {
        notificationId: outcome.notificationId,
        channel: outcome.channel,
        status: outcome.status,
      });
    } catch (error) {
      this.logger.error('Failed to record delivery outcome', {
        error: error instanceof Error ? error.message : 'Unknown error',
        outcome,
      });
      throw error;
    }
  }

  private async updateNotificationStatusBasedOnDeliveries(notificationId: string): Promise<void> {
    const deliveries = await deliveryRepository.findByNotificationId(notificationId);

    if (deliveries.length === 0) {
      return;
    }

    const allDelivered = deliveries.every((d) => d.status === 'DELIVERED');
    const allFailed = deliveries.every((d) => d.status === 'FAILED');
    const someDelivered = deliveries.some((d) => d.status === 'DELIVERED');

    if (allDelivered) {
      await notificationRepository.updateStatus(notificationId, NotificationStatus.DELIVERED);
    } else if (allFailed) {
      await notificationRepository.updateStatus(notificationId, NotificationStatus.FAILED);
    } else if (someDelivered) {
      await notificationRepository.updateStatus(notificationId, NotificationStatus.PARTIALLY_DELIVERED);
    }
  }

  private async createAuditLog(data: {
    action: string;
    notificationId?: string;
    details?: Record<string, unknown>;
  }): Promise<void> {
    try {
      const createData: Prisma.AuditLogCreateInput = {
        action: data.action,
        actorType: 'SYSTEM',
        details: data.details as Prisma.JsonObject,
        timestamp: new Date(),
      };

      if (data.notificationId) {
        const notification = await notificationRepository.findByNotificationId(data.notificationId);
        if (notification) {
          createData.notification = { connect: { id: notification.id } };
        }
      }

      await auditRepository.create(createData);
    } catch (error) {
      this.logger.error('Failed to create audit log', {
        error: error instanceof Error ? error.message : 'Unknown error',
        data,
      });
    }
  }

  private generateIdempotencyKey(intent: NotificationIntent): string {
    return `${intent.eventId}-${intent.type}-${intent.target.userId || 'bulk'}`;
  }
}

export const stateManager = new StateManager();
