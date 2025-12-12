import { prisma } from '../config/database';
import { ChannelDeliveryRecord, DeliveryStatus, ChannelType, Prisma } from '@prisma/client';
import { logger } from '../config/logger';

export class DeliveryRepository {
  async create(data: Prisma.ChannelDeliveryRecordCreateInput): Promise<ChannelDeliveryRecord> {
    try {
      return await prisma.channelDeliveryRecord.create({ data });
    } catch (error) {
      logger.error('Failed to create delivery record', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async findById(id: string): Promise<ChannelDeliveryRecord | null> {
    try {
      return await prisma.channelDeliveryRecord.findUnique({
        where: { id },
        include: { notification: true },
      });
    } catch (error) {
      logger.error('Failed to find delivery record by ID', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async findByNotificationId(notificationId: string): Promise<ChannelDeliveryRecord[]> {
    try {
      return await prisma.channelDeliveryRecord.findMany({
        where: { notificationId },
        orderBy: { createdAt: 'asc' },
      });
    } catch (error) {
      logger.error('Failed to find delivery records by notification ID', {
        notificationId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async findByNotificationAndChannel(
    notificationId: string,
    channel: ChannelType
  ): Promise<ChannelDeliveryRecord | null> {
    try {
      return await prisma.channelDeliveryRecord.findFirst({
        where: {
          notificationId,
          channel,
        },
      });
    } catch (error) {
      logger.error('Failed to find delivery record by notification and channel', {
        notificationId,
        channel,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async updateStatus(
    id: string,
    status: DeliveryStatus,
    data?: {
      providerMessageId?: string;
      providerResponse?: object;
      failureReason?: string;
      errorCode?: string;
      errorDetails?: object;
    }
  ): Promise<ChannelDeliveryRecord> {
    try {
      const updateData: Prisma.ChannelDeliveryRecordUpdateInput = {
        status,
        ...data,
        ...(status === DeliveryStatus.SENT && { sentAt: new Date() }),
        ...(status === DeliveryStatus.DELIVERED && { deliveredAt: new Date() }),
        ...(status === DeliveryStatus.FAILED && { failedAt: new Date() }),
      };

      return await prisma.channelDeliveryRecord.update({
        where: { id },
        data: updateData,
      });
    } catch (error) {
      logger.error('Failed to update delivery status', {
        id,
        status,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async incrementAttemptCount(id: string): Promise<ChannelDeliveryRecord> {
    try {
      return await prisma.channelDeliveryRecord.update({
        where: { id },
        data: {
          attemptCount: { increment: 1 },
          lastAttemptAt: new Date(),
        },
      });
    } catch (error) {
      logger.error('Failed to increment attempt count', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async findFailedDeliveries(
    options: {
      channel?: ChannelType;
      provider?: string;
      limit?: number;
    } = {}
  ): Promise<ChannelDeliveryRecord[]> {
    const { channel, provider, limit = 100 } = options;

    try {
      return await prisma.channelDeliveryRecord.findMany({
        where: {
          status: DeliveryStatus.FAILED,
          ...(channel && { channel }),
          ...(provider && { provider }),
        },
        orderBy: { failedAt: 'desc' },
        take: limit,
      });
    } catch (error) {
      logger.error('Failed to find failed deliveries', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }
}

export const deliveryRepository = new DeliveryRepository();
