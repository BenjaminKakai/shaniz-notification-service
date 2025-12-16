import { Request, Response, NextFunction } from 'express';
import { broadcastService } from '../services/broadcast.service';
import {
  createBroadcastSchema,
  updateBroadcastSchema,
  rescheduleBroadcastSchema,
  getBroadcastsSchema,
} from '../validators/broadcast.validator';

export class BroadcastController {
  async createBroadcast(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validatedData = createBroadcastSchema.parse(req.body);
      const triggeredBy = (req as any).user?.id || 'system';

      const broadcast = await broadcastService.createBroadcast(validatedData, triggeredBy);

      res.status(201).json({
        message: 'Broadcast created successfully',
        broadcast,
      });
    } catch (error) {
      next(error);
    }
  }

  async getBroadcasts(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validatedQuery = getBroadcastsSchema.parse(req.query);

      const result = await broadcastService.getBroadcasts({
        status: validatedQuery.status as any,
        channel: validatedQuery.channel,
        limit: validatedQuery.limit,
        offset: validatedQuery.offset,
      });

      res.status(200).json({
        broadcasts: result.broadcasts,
        pagination: {
          total: result.total,
          limit: validatedQuery.limit || 20,
          offset: validatedQuery.offset || 0,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getBroadcastById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const broadcast = await broadcastService.getBroadcastById(req.params.id!);

      res.status(200).json({
        broadcast,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateBroadcast(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validatedData = updateBroadcastSchema.parse(req.body);

      const broadcast = await broadcastService.updateBroadcast(req.params.id!, validatedData);

      res.status(200).json({
        message: 'Broadcast updated successfully',
        broadcast,
      });
    } catch (error) {
      next(error);
    }
  }

  async cancelBroadcast(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const message = await broadcastService.cancelBroadcast(req.params.id!);

      res.status(200).json({
        message,
      });
    } catch (error) {
      next(error);
    }
  }

  async rescheduleBroadcast(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validatedData = rescheduleBroadcastSchema.parse(req.body);

      const message = await broadcastService.rescheduleBroadcast(
        req.params.id!,
        new Date(validatedData.scheduledAt)
      );

      res.status(200).json({
        message,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteBroadcast(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const message = await broadcastService.deleteBroadcast(req.params.id!);

      res.status(200).json({
        message,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const broadcastController = new BroadcastController();
