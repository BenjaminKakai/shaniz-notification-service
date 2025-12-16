import { prisma } from '../config/database';
import { Broadcast, BroadcastStatus, Prisma } from '@prisma/client';
import { logger } from '../config/logger';

export class BroadcastRepository {
  async create(data: Prisma.BroadcastCreateInput): Promise<Broadcast> {
    try {
      return await prisma.broadcast.create({
        data,
        include: {
          template: true,
        },
      });
    } catch (error) {
      logger.error('Failed to create broadcast', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async findById(id: string): Promise<Broadcast | null> {
    try {
      return await prisma.broadcast.findUnique({
        where: { id },
        include: {
          template: true,
        },
      });
    } catch (error) {
      logger.error('Failed to find broadcast by ID', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async findMany(filters: {
    status?: BroadcastStatus;
    channel?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ broadcasts: Broadcast[]; total: number }> {
    const { status, channel, limit = 20, offset = 0 } = filters;

    try {
      const where: Prisma.BroadcastWhereInput = {
        ...(status && { status }),
        ...(channel && { channel: channel as any }),
        deletedAt: null,
      };

      const [broadcasts, total] = await Promise.all([
        prisma.broadcast.findMany({
          where,
          include: {
            template: true,
          },
          orderBy: { createdAt: 'desc' },
          take: limit,
          skip: offset,
        }),
        prisma.broadcast.count({ where }),
      ]);

      return { broadcasts, total };
    } catch (error) {
      logger.error('Failed to find broadcasts', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async update(id: string, data: Prisma.BroadcastUpdateInput): Promise<Broadcast> {
    try {
      return await prisma.broadcast.update({
        where: { id },
        data,
        include: {
          template: true,
        },
      });
    } catch (error) {
      logger.error('Failed to update broadcast', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async cancel(id: string): Promise<Broadcast> {
    try {
      return await prisma.broadcast.update({
        where: { id },
        data: {
          status: BroadcastStatus.CANCELLED,
        },
      });
    } catch (error) {
      logger.error('Failed to cancel broadcast', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async reschedule(id: string, scheduledAt: Date): Promise<Broadcast> {
    try {
      return await prisma.broadcast.update({
        where: { id },
        data: {
          scheduledAt,
          status: BroadcastStatus.SCHEDULED,
        },
      });
    } catch (error) {
      logger.error('Failed to reschedule broadcast', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async softDelete(id: string): Promise<Broadcast> {
    try {
      return await prisma.broadcast.update({
        where: { id },
        data: {
          deletedAt: new Date(),
        },
      });
    } catch (error) {
      logger.error('Failed to soft delete broadcast', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async findScheduledBroadcasts(limit: number = 100): Promise<Broadcast[]> {
    try {
      return await prisma.broadcast.findMany({
        where: {
          status: BroadcastStatus.SCHEDULED,
          scheduledAt: {
            lte: new Date(),
          },
          deletedAt: null,
        },
        include: {
          template: true,
        },
        orderBy: { scheduledAt: 'asc' },
        take: limit,
      });
    } catch (error) {
      logger.error('Failed to find scheduled broadcasts', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async markAsExecuted(id: string): Promise<Broadcast> {
    try {
      return await prisma.broadcast.update({
        where: { id },
        data: {
          status: BroadcastStatus.SENT,
          executedAt: new Date(),
        },
      });
    } catch (error) {
      logger.error('Failed to mark broadcast as executed', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async markAsFailed(id: string): Promise<Broadcast> {
    try {
      return await prisma.broadcast.update({
        where: { id },
        data: {
          status: BroadcastStatus.FAILED,
          executedAt: new Date(),
        },
      });
    } catch (error) {
      logger.error('Failed to mark broadcast as failed', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async updateRecipientCount(id: string, count: number): Promise<Broadcast> {
    try {
      return await prisma.broadcast.update({
        where: { id },
        data: {
          recipientCount: count,
        },
      });
    } catch (error) {
      logger.error('Failed to update recipient count', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }
}

export const broadcastRepository = new BroadcastRepository();
