import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import { config } from './config/env';
import { logger } from './config/logger';
import { correlationIdMiddleware } from './middleware/correlation-id';
import { errorHandler, notFoundHandler } from './middleware/error-handler';
import healthRoutes from './routes/health';
import notificationRoutes from './routes/notification-routes';
import broadcastRoutes from './routes/broadcast.routes';
import userPreferenceRoutes from './routes/user-preference.routes';
import cacheRoutes from './routes/cache.routes';
import birthdayRoutes from './routes/birthday.routes';
import templateRoutes from './routes/template.routes';

export function createApp(): Express {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(compression());
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  app.use(
    morgan('combined', {
      stream: {
        write: (message: string) => {
          logger.info(message.trim());
        },
      },
    })
  );

  app.use(correlationIdMiddleware);

  app.use('/api/health', healthRoutes);
  app.use('/ready', healthRoutes);
  app.use('/metrics', healthRoutes);

  app.use('/api/v1/notifications', notificationRoutes);
  app.use('/api/v1/broadcasts', broadcastRoutes);
  app.use('/api/v1/preferences', userPreferenceRoutes);
  app.use('/api/v1/templates', templateRoutes);
  app.use('/api/v1/cache', cacheRoutes);
  app.use('/api/v1/birthday', birthdayRoutes);

  app.get('/', (_req, res) => {
    res.json({
      service: 'Wasaa Notification Service',
      version: '1.0.0',
      status: 'running',
      environment: config.NODE_ENV,
      timestamp: new Date().toISOString(),
      endpoints: {
        health: '/api/health/status',
        ready: '/ready',
        metrics: '/metrics',
        notifications: '/api/v1/notifications',
        broadcasts: '/api/v1/broadcasts',
        preferences: '/api/v1/preferences',
        templates: '/api/v1/templates',
        cache: '/api/v1/cache',
        birthday: '/api/v1/birthday',
      },
    });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
