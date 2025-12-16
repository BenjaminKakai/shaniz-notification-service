import { broadcastRepository } from '../repositories/broadcast-repository';
import { templateRepository } from '../repositories/template-repository';
import { Broadcast, BroadcastStatus } from '@prisma/client';
import { logger } from '../config/logger';
import { NotFoundError, BadRequestError } from '../exceptions';
import { CreateBroadcastInput, UpdateBroadcastInput } from '../validators/broadcast.validator';

export class BroadcastService {
  async createBroadcast(
    data: CreateBroadcastInput,
    triggeredBy: string
  ): Promise<Broadcast> {
    try {
      // Validate template exists
      const template = await templateRepository.findById(data.templateId);
      if (!template) {
        throw new NotFoundError('Template not found');
      }

      if (!template.isActive) {
        throw new BadRequestError('Template is not active');
      }

      // Create broadcast
      const broadcast = await broadcastRepository.create({
        title: data.title,
        triggeredBy,
        template: {
          connect: { id: data.templateId },
        },
        channel: data.channel as any,
        scheduledAt: new Date(data.scheduledAt),
        audience: data.audience || {},
        priority: data.priority as any,
        payload: data.payload,
      });

      logger.info('Broadcast created successfully', {
        broadcastId: broadcast.id,
        triggeredBy,
      });

      return broadcast;
    } catch (error) {
      logger.error('Failed to create broadcast', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async getBroadcasts(filters: {
    status?: BroadcastStatus;
    channel?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ broadcasts: Broadcast[]; total: number }> {
    try {
      return await broadcastRepository.findMany(filters);
    } catch (error) {
      logger.error('Failed to get broadcasts', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async getBroadcastById(id: string): Promise<Broadcast> {
    try {
      const broadcast = await broadcastRepository.findById(id);
      if (!broadcast) {
        throw new NotFoundError('Broadcast not found');
      }
      return broadcast;
    } catch (error) {
      logger.error('Failed to get broadcast by ID', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async updateBroadcast(id: string, data: UpdateBroadcastInput): Promise<Broadcast> {
    try {
      const broadcast = await broadcastRepository.findById(id);
      if (!broadcast) {
        throw new NotFoundError('Broadcast not found');
      }

      // Validate template if provided
      if (data.templateId) {
        const template = await templateRepository.findById(data.templateId);
        if (!template) {
          throw new NotFoundError('Template not found');
        }
        if (!template.isActive) {
          throw new BadRequestError('Template is not active');
        }
      }

      // Don't allow updating sent or cancelled broadcasts
      if (broadcast.status === BroadcastStatus.SENT) {
        throw new BadRequestError('Cannot update a broadcast that has already been sent');
      }

      if (broadcast.status === BroadcastStatus.CANCELLED) {
        throw new BadRequestError('Cannot update a cancelled broadcast');
      }

      const updatedBroadcast = await broadcastRepository.update(id, {
        ...(data.title && { title: data.title }),
        ...(data.templateId && { templateId: data.templateId }),
        ...(data.channel && { channel: data.channel as any }),
        ...(data.scheduledAt && { scheduledAt: new Date(data.scheduledAt) }),
        ...(data.audience && { audience: data.audience }),
        ...(data.priority && { priority: data.priority as any }),
        ...(data.payload && { payload: data.payload }),
      });

      logger.info('Broadcast updated successfully', {
        broadcastId: id,
      });

      return updatedBroadcast;
    } catch (error) {
      logger.error('Failed to update broadcast', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async cancelBroadcast(id: string): Promise<string> {
    try {
      const broadcast = await broadcastRepository.findById(id);
      if (!broadcast) {
        throw new NotFoundError('Broadcast not found');
      }

      if (broadcast.status === BroadcastStatus.SENT) {
        throw new BadRequestError('Cannot cancel a broadcast that has already been sent');
      }

      if (broadcast.status === BroadcastStatus.CANCELLED) {
        throw new BadRequestError('Broadcast is already cancelled');
      }

      await broadcastRepository.cancel(id);

      logger.info('Broadcast cancelled successfully', {
        broadcastId: id,
      });

      return 'Broadcast cancelled successfully';
    } catch (error) {
      logger.error('Failed to cancel broadcast', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async rescheduleBroadcast(id: string, scheduledAt: Date): Promise<string> {
    try {
      const broadcast = await broadcastRepository.findById(id);
      if (!broadcast) {
        throw new NotFoundError('Broadcast not found');
      }

      if (broadcast.status === BroadcastStatus.SENT) {
        throw new BadRequestError(
          'Cannot reschedule a broadcast that has already been sent'
        );
      }

      if (broadcast.status === BroadcastStatus.CANCELLED) {
        throw new BadRequestError('Cannot reschedule a cancelled broadcast');
      }

      await broadcastRepository.reschedule(id, scheduledAt);

      logger.info('Broadcast rescheduled successfully', {
        broadcastId: id,
        newScheduledAt: scheduledAt,
      });

      return 'Broadcast rescheduled successfully';
    } catch (error) {
      logger.error('Failed to reschedule broadcast', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async deleteBroadcast(id: string): Promise<string> {
    try {
      const broadcast = await broadcastRepository.findById(id);
      if (!broadcast) {
        throw new NotFoundError('Broadcast not found');
      }

      if (broadcast.status === BroadcastStatus.SENT) {
        throw new BadRequestError('Cannot delete a broadcast that has already been sent');
      }

      await broadcastRepository.softDelete(id);

      logger.info('Broadcast deleted successfully', {
        broadcastId: id,
      });

      return 'Broadcast deleted successfully';
    } catch (error) {
      logger.error('Failed to delete broadcast', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async getScheduledBroadcasts(): Promise<Broadcast[]> {
    try {
      return await broadcastRepository.findScheduledBroadcasts();
    } catch (error) {
      logger.error('Failed to get scheduled broadcasts', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }
}

export const broadcastService = new BroadcastService();
