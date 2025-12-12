import { Request, Response, NextFunction } from 'express';
import { notificationService } from '../services/notification-service';
import {
  createNotificationSchema,
  notificationQuerySchema,
} from '../validators/notification-schemas';
import { ValidationError } from '../exceptions';
import { AuthenticatedRequest } from '../middleware/auth';

export class NotificationController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validation = createNotificationSchema.safeParse(req.body);
      if (!validation.success) {
        throw new ValidationError(validation.error.message);
      }

      const { scheduledAt, ...rest } = validation.data;
      const data = {
        ...rest,
        ...(scheduledAt && { scheduledAt: new Date(scheduledAt) }),
      };

      const result = await notificationService.createNotification(data);

      res.status(201).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id;
      if (!id) {
        throw new ValidationError('Notification ID is required');
      }
      const notification = await notificationService.getNotification(id);

      if (!notification) {
        res.status(404).json({
          success: false,
          error: 'Notification not found',
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: notification,
      });
    } catch (error) {
      next(error);
    }
  }

  async getUserNotifications(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      const userId = authReq.user.id;

      const validation = notificationQuerySchema.safeParse(req.query);
      if (!validation.success) {
        throw new ValidationError(validation.error.message);
      }

      const queryData = {
        limit: validation.data.limit,
        offset: validation.data.offset,
        ...(validation.data.type && { type: validation.data.type }),
      };

      const result = await notificationService.getUserNotifications(userId, queryData);

      res.status(200).json({
        success: true,
        data: result.notifications,
        pagination: {
          total: result.total,
          limit: validation.data.limit,
          offset: validation.data.offset,
        },
      });
    } catch (error) {
      next(error);
    }
  }
}

export const notificationController = new NotificationController();
