import { notificationRepository } from '../repositories/notification-repository';
import { stateManager } from '../modules/state/state-manager';
import { preferenceResolver } from '../modules/preference/preference-resolver';
import { templateEngine } from '../modules/template/template-engine';
import { Logger } from '../config/logger';
import {
  NotificationIntent,
  NotificationPriority,
  NotificationType,
  ChannelType,
  NotificationStatus,
} from '../types';
import { v4 as uuidv4 } from 'uuid';
import { generateIdempotencyKey } from '../utils/idempotency';

export class NotificationService {
  private logger: Logger;

  constructor() {
    this.logger = new Logger({ service: 'NotificationService' });
  }

  async createNotification(data: {
    type: NotificationType;
    userId?: string;
    priority?: NotificationPriority;
    payload: Record<string, unknown>;
    metadata?: Record<string, unknown>;
    channels?: ChannelType[];
    templateId?: string;
    scheduledAt?: Date;
  }): Promise<{ notificationId: string }> {
    try {
      const intent: NotificationIntent = {
        eventId: uuidv4(),
        notificationId: uuidv4(),
        type: data.type,
        target: { userId: data.userId },
        priority: data.priority || NotificationPriority.NORMAL,
        payload: data.payload,
        metadata: data.metadata,
        timestamp: new Date(),
        channels: data.channels,
        templateId: data.templateId,
        scheduledAt: data.scheduledAt,
        idempotencyKey: generateIdempotencyKey(data),
      };

      const notificationId = await stateManager.createNotification(intent);

      this.logger.info('Notification created successfully', { notificationId });

      // Trigger async delivery if not scheduled for later
      if (!data.scheduledAt || data.scheduledAt <= new Date()) {
        setImmediate(async () => {
          try {
            // Import here to avoid circular dependency
            const { deliveryService } = await import('./delivery.service');
            await deliveryService.deliverNotification(notificationId);
          } catch (error) {
            this.logger.error('Failed to trigger delivery', {
              error: error instanceof Error ? error.message : 'Unknown error',
              notificationId,
            });
          }
        });
      }

      return { notificationId };
    } catch (error) {
      this.logger.error('Failed to create notification', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async getNotification(id: string): Promise<unknown> {
    try {
      const notification = await notificationRepository.findByNotificationId(id);
      return notification;
    } catch (error) {
      this.logger.error('Failed to get notification', {
        error: error instanceof Error ? error.message : 'Unknown error',
        id,
      });
      throw error;
    }
  }

  async getUserNotifications(
    userId: string,
    options: {
      limit?: number;
      offset?: number;
      status?: NotificationStatus;
      type?: NotificationType;
    } = {}
  ): Promise<{ notifications: unknown[]; total: number }> {
    try {
      return await notificationRepository.findByUserId(userId, options);
    } catch (error) {
      this.logger.error('Failed to get user notifications', {
        error: error instanceof Error ? error.message : 'Unknown error',
        userId,
      });
      throw error;
    }
  }

  async getAllNotifications(options: {
    limit?: number;
    offset?: number;
    userId?: string;
    status?: NotificationStatus;
    type?: NotificationType;
  } = {}): Promise<{ notifications: unknown[]; total: number }> {
    try {
      return await notificationRepository.findAll(options);
    } catch (error) {
      this.logger.error('Failed to get all notifications', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async deleteNotification(id: string): Promise<void> {
    try {
      await notificationRepository.deleteById(id);
      this.logger.info('Notification deleted successfully', { id });
    } catch (error) {
      this.logger.error('Failed to delete notification', {
        error: error instanceof Error ? error.message : 'Unknown error',
        id,
      });
      throw error;
    }
  }

  async getDeliveries(options: {
    limit?: number;
    offset?: number;
    status?: string;
  } = {}): Promise<{ deliveries: unknown[]; total: number }> {
    try {
      return await notificationRepository.findDeliveries(options);
    } catch (error) {
      this.logger.error('Failed to get deliveries', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async getDeliveryById(id: string): Promise<unknown> {
    try {
      return await notificationRepository.findDeliveryById(id);
    } catch (error) {
      this.logger.error('Failed to get delivery', {
        error: error instanceof Error ? error.message : 'Unknown error',
        id,
      });
      throw error;
    }
  }

  async processNotification(notificationId: string): Promise<void> {
    try {
      const notification = await notificationRepository.findByNotificationId(notificationId);
      if (!notification) {
        throw new Error('Notification not found');
      }

      if (!notification.userId) {
        this.logger.warn('Bulk notifications not yet supported', { notificationId });
        return;
      }

      const enabledChannels = await preferenceResolver.filterEnabledChannels(
        notification.userId,
        notification.channels as ChannelType[],
        notification.type
      );

      if (enabledChannels.length === 0) {
        await stateManager.updateStatus(notificationId, NotificationStatus.SUPPRESSED);
        return;
      }

      const messages = await templateEngine.renderForChannels(
        notification.type,
        enabledChannels,
        notification.payload as Record<string, unknown>
      );

      this.logger.info('Notification processed', {
        notificationId,
        channels: enabledChannels,
        messageCount: messages.length,
      });

      await stateManager.updateStatus(notificationId, NotificationStatus.PROCESSING);
    } catch (error) {
      this.logger.error('Failed to process notification', {
        error: error instanceof Error ? error.message : 'Unknown error',
        notificationId,
      });
      throw error;
    }
  }
}

export const notificationService = new NotificationService();
