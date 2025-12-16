import { Socket } from 'socket.io';
import { notificationRepository } from '../repositories/notification-repository';
import { logger } from '../config/logger';

interface AuthenticatedSocket extends Socket {
  user?: {
    id: string;
    email: string;
    roles: string[];
  };
}

interface UserNotificationsPayload {
  pageSize?: number;
  page?: number;
}

interface MarkNotificationPayload {
  notificationId: string;
}

export const socketEventHandlers = (socket: AuthenticatedSocket): void => {
  const userId = socket.user?.id;

  if (!userId) {
    logger.error('Socket event handler called without user ID');
    return;
  }

  // Get user notifications with pagination
  socket.on('user-notifications', async (payload: UserNotificationsPayload) => {
    try {
      const page = payload.page || 1;
      const pageSize = payload.pageSize || 10;

      const notifications = await notificationRepository.findUserNotifications(userId, {
        limit: pageSize,
        offset: (page - 1) * pageSize,
      });

      const total = await notificationRepository.countUserNotifications(userId);

      socket.emit('user-notifications', {
        success: true,
        notifications: notifications,
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize),
        },
        message: 'Notifications fetched successfully',
      });
    } catch (error) {
      logger.error('Error fetching user notifications via WebSocket', {
        userId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      socket.emit('user-notifications', {
        success: false,
        message: 'Failed to fetch user notifications',
      });
    }
  });

  // Mark all notifications as read
  socket.on('mark-all-as-read', async () => {
    try {
      await notificationRepository.markAllAsRead(userId);
      socket.emit('mark-all-as-read-done', {
        success: true,
        message: 'All notifications marked as read',
      });
    } catch (error) {
      logger.error('Error marking all notifications as read via WebSocket', {
        userId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      socket.emit('mark-all-as-read-done', {
        success: false,
        message: 'Failed to mark all as read',
      });
    }
  });

  // Mark single notification as read
  socket.on('mark-notification-as-read', async (payload: MarkNotificationPayload) => {
    try {
      const { notificationId } = payload;

      if (!notificationId) {
        throw new Error('notificationId is required');
      }

      const updatedNotification = await notificationRepository.markAsRead(notificationId);

      socket.emit('mark-notification-as-read', {
        success: true,
        message: 'Notification marked as read',
        notification: updatedNotification,
      });
    } catch (error) {
      logger.error('Error marking notification as read via WebSocket', {
        userId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      socket.emit('mark-notification-as-read', {
        success: false,
        message: 'Failed to mark notification as read',
      });
    }
  });

  // Get unread count
  socket.on('get-unread-count', async () => {
    try {
      const count = await notificationRepository.getUnreadCount(userId);
      socket.emit('get-unread-count', {
        success: true,
        count,
      });
    } catch (error) {
      logger.error('Error fetching unread count via WebSocket', {
        userId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      socket.emit('get-unread-count', {
        success: false,
        message: 'Failed to fetch unread count',
      });
    }
  });
};
