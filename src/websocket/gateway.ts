import { Server as HTTPServer } from 'http';
import { Server, Socket } from 'socket.io';
import axios from 'axios';
import { config } from '../config/env';
import { redisClient } from '../config/redis';
import { logger } from '../config/logger';
import { socketEventHandlers } from './socketHandlers';

let ioInstance: Server | null = null;

interface AuthenticatedSocket extends Socket {
  user?: {
    id: string;
    email: string;
    roles: string[];
  };
}

export const initializeWebSocket = (httpServer: HTTPServer): Server => {
  const io = new Server(httpServer, {
    cors: {
      origin: config.WHITELISTED_DOMAINS?.split(',') || '*',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Authentication middleware
  io.use(async (socket: AuthenticatedSocket, next) => {
    const headers = socket.handshake.headers;
    const token = headers.authorization?.split(' ')[1];
    const apiKey = headers['x-api-key'] as string;

    if (!token || !apiKey) {
      logger.error('WebSocket authentication error: Token or API key not provided');
      return next(new Error('Authentication error: Token or API key not provided'));
    }

    try {
      const result = await axios.get(`${config.USER_SERVICE_URL}/users/verify-token`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'x-api-key': apiKey,
        },
      });

      if (result.status === 200 && result.data.user) {
        socket.user = result.data.user;
        next();
      } else {
        logger.error('WebSocket authentication error: Invalid or expired token');
        socket.emit('authentication_error', 'Invalid or expired token');
        return next(new Error('Authentication error: Invalid or expired token'));
      }
    } catch (error) {
      const errorMessage = axios.isAxiosError(error)
        ? error.response?.data || error.message
        : 'An error occurred';
      logger.error('WebSocket authentication error', { error: errorMessage });
      return next(new Error(`Authentication error: ${errorMessage}`));
    }
  });

  // Connection handler
  io.on('connection', (socket: AuthenticatedSocket) => {
    if (!socket.user || !socket.user.id) {
      logger.error('Connection error: User ID not found in socket user data');
      socket.disconnect(true);
      return;
    }

    const userId = socket.user.id;

    // Store userId -> socket.id in Redis for presence tracking
    redisClient
      .set(`socket_user:${userId}`, socket.id)
      .catch((err) => {
        logger.error('Failed to store socket user in Redis', { error: err });
      });

    logger.info(`User ${userId} connected via WebSocket`, {
      socketId: socket.id,
      userId,
    });

    // Register event handlers for the socket
    socketEventHandlers(socket as AuthenticatedSocket);

    // Disconnect handler
    socket.on('disconnect', async () => {
      logger.info(`User ${userId} disconnected`, { socketId: socket.id });
      try {
        await redisClient.del(`socket_user:${userId}`);
      } catch (err) {
        logger.error('Failed to remove socket user from Redis', { error: err });
      }
    });
  });

  ioInstance = io;
  logger.info('WebSocket server initialized successfully');
  return io;
};

export const getIO = (): Server => {
  if (!ioInstance) {
    throw new Error('Socket.io not initialized!');
  }
  return ioInstance;
};

export const sendNotificationToUser = async (
  userId: string,
  event: string,
  data: any
): Promise<void> => {
  try {
    const socketId = await redisClient.get(`socket_user:${userId}`);
    if (socketId && ioInstance) {
      ioInstance.to(socketId).emit(event, data);
      logger.info('Notification sent to user via WebSocket', {
        userId,
        event,
        socketId,
      });
    } else {
      logger.debug('User not connected via WebSocket', { userId });
    }
  } catch (error) {
    logger.error('Failed to send notification via WebSocket', {
      userId,
      event,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
