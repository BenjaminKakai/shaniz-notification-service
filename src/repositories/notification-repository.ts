import { prisma } from '../config/database';
import {
  Notification,
  NotificationType,
  NotificationStatus,
  Prisma,
} from '@prisma/client';
import { logger } from '../config/logger';

export class NotificationRepository {
  async create(data: Prisma.NotificationCreateInput): Promise<Notification> {
    try {
      return await prisma.notification.create({
        data,
        include: {
          deliveryRecords: true,
          template: true,
        },
      });
    } catch (error) {
      logger.error('Failed to create notification', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async findById(id: string): Promise<Notification | null> {
    try {
      return await prisma.notification.findUnique({
        where: { id },
        include: {
          deliveryRecords: true,
          template: true,
          auditLogs: {
            orderBy: { timestamp: 'desc' },
            take: 10,
          },
        },
      });
    } catch (error) {
      logger.error('Failed to find notification by ID', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async findByNotificationId(notificationId: string): Promise<Notification | null> {
    try {
      return await prisma.notification.findUnique({
        where: { notificationId },
        include: {
          deliveryRecords: true,
          template: true,
        },
      });
    } catch (error) {
      logger.error('Failed to find notification by notificationId', {
        notificationId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async findByIdempotencyKey(idempotencyKey: string): Promise<Notification | null> {
    try {
      return await prisma.notification.findUnique({
        where: { idempotencyKey },
      });
    } catch (error) {
      logger.error('Failed to find notification by idempotency key', {
        idempotencyKey,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async findByUserId(
    userId: string,
    options: {
      limit?: number;
      offset?: number;
      status?: NotificationStatus;
      type?: NotificationType;
    } = {}
  ): Promise<{ notifications: Notification[]; total: number }> {
    const { limit = 20, offset = 0, status, type } = options;

    try {
      const where: Prisma.NotificationWhereInput = {
        userId,
        ...(status && { status }),
        ...(type && { type }),
      };

      const [notifications, total] = await Promise.all([
        prisma.notification.findMany({
          where,
          include: {
            deliveryRecords: true,
          },
          orderBy: { createdAt: 'desc' },
          take: limit,
          skip: offset,
        }),
        prisma.notification.count({ where }),
      ]);

      return { notifications, total };
    } catch (error) {
      logger.error('Failed to find notifications by userId', {
        userId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async updateStatus(id: string, status: NotificationStatus): Promise<Notification> {
    try {
      return await prisma.notification.update({
        where: { id },
        data: {
          status,
          ...(status === NotificationStatus.DELIVERED && { completedAt: new Date() }),
          ...(status === NotificationStatus.FAILED && { completedAt: new Date() }),
        },
      });
    } catch (error) {
      logger.error('Failed to update notification status', {
        id,
        status,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async incrementRetryCount(id: string): Promise<Notification> {
    try {
      return await prisma.notification.update({
        where: { id },
        data: {
          retryCount: { increment: 1 },
          lastRetryAt: new Date(),
        },
      });
    } catch (error) {
      logger.error('Failed to increment retry count', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async markAsProcessed(id: string): Promise<Notification> {
    try {
      return await prisma.notification.update({
        where: { id },
        data: {
          status: NotificationStatus.PROCESSING,
          processedAt: new Date(),
        },
      });
    } catch (error) {
      logger.error('Failed to mark notification as processed', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async findPendingNotifications(limit: number = 100): Promise<Notification[]> {
    try {
      return await prisma.notification.findMany({
        where: {
          status: NotificationStatus.PENDING,
          OR: [{ scheduledAt: null }, { scheduledAt: { lte: new Date() } }],
        },
        orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }],
        take: limit,
      });
    } catch (error) {
      logger.error('Failed to find pending notifications', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async delete(id: string): Promise<void> {
    try {
      await prisma.notification.delete({
        where: { id },
      });
    } catch (error) {
      logger.error('Failed to delete notification', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async markAsRead(id: string): Promise<Notification> {
    try {
      return await prisma.notification.update({
        where: { id },
        data: { readReceipt: true },
      });
    } catch (error) {
      logger.error('Failed to mark notification as read', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async markAllAsRead(userId: string): Promise<number> {
    try {
      const result = await prisma.notification.updateMany({
        where: {
          userId,
          readReceipt: false,
        },
        data: { readReceipt: true },
      });
      return result.count;
    } catch (error) {
      logger.error('Failed to mark all notifications as read', {
        userId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async getUnreadCount(userId: string): Promise<number> {
    try {
      return await prisma.notification.count({
        where: {
          userId,
          readReceipt: false,
        },
      });
    } catch (error) {
      logger.error('Failed to get unread count', {
        userId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async findUserNotifications(
    userId: string,
    options: { limit?: number; offset?: number } = {}
  ): Promise<Notification[]> {
    const { limit = 20, offset = 0 } = options;

    try {
      return await prisma.notification.findMany({
        where: { userId },
        include: {
          deliveryRecords: true,
          template: true,
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      });
    } catch (error) {
      logger.error('Failed to find user notifications', {
        userId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async countUserNotifications(userId: string): Promise<number> {
    try {
      return await prisma.notification.count({
        where: { userId },
      });
    } catch (error) {
      logger.error('Failed to count user notifications', {
        userId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async findAll(options: {
    limit?: number;
    offset?: number;
    userId?: string;
    status?: NotificationStatus;
    type?: NotificationType;
  } = {}): Promise<{ notifications: Notification[]; total: number }> {
    const { limit = 20, offset = 0, userId, status, type } = options;

    try {
      const where: Prisma.NotificationWhereInput = {
        ...(userId && { userId }),
        ...(status && { status }),
        ...(type && { type }),
      };

      const [notifications, total] = await Promise.all([
        prisma.notification.findMany({
          where,
          include: {
            deliveryRecords: true,
            template: true,
          },
          orderBy: { createdAt: 'desc' },
          take: limit,
          skip: offset,
        }),
        prisma.notification.count({ where }),
      ]);

      return { notifications, total };
    } catch (error) {
      logger.error('Failed to find all notifications', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async deleteById(id: string): Promise<void> {
    try {
      await prisma.notification.delete({
        where: { id },
      });
    } catch (error) {
      logger.error('Failed to delete notification by ID', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async findDeliveries(options: {
    limit?: number;
    offset?: number;
    status?: string;
  } = {}): Promise<{ deliveries: any[]; total: number }> {
    const { limit = 20, offset = 0, status } = options;

    try {
      const where: any = {
        ...(status && { status }),
      };

      const [deliveries, total] = await Promise.all([
        prisma.channelDeliveryRecord.findMany({
          where,
          include: {
            notification: {
              select: {
                id: true,
                notificationId: true,
                type: true,
                userId: true,
                createdAt: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: limit,
          skip: offset,
        }),
        prisma.channelDeliveryRecord.count({ where }),
      ]);

      return { deliveries, total };
    } catch (error) {
      logger.error('Failed to find deliveries', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async findDeliveryById(id: string): Promise<any | null> {
    try {
      return await prisma.channelDeliveryRecord.findUnique({
        where: { id },
        include: {
          notification: true,
        },
      });
    } catch (error) {
      logger.error('Failed to find delivery by ID', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }
}

export const notificationRepository = new NotificationRepository();
