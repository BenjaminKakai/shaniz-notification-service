import { NextFunction, Request, Response } from 'express';
import axios from 'axios';
import { config } from '../config/env';
import { logger } from '../config/logger';
import { redisClient } from '../config/redis';

export interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    email: string;
    role: string;
    permissions: string[];
    type: 'admin' | 'user';
    rolePermissions: string[];
  };
  source?: string;
}

interface RolePermission {
  id: number;
  permissions: {
    id: string;
    title: string;
  };
}

interface UserServiceResponse {
  tokens?: { access_token: string; refresh_token: string };
  user: {
    id: string;
    email: string;
    role?: { id: string; title: string; role_permissions?: RolePermission[] };
    permissions?: string[];
  };
  message?: string;
}

export const authMiddleware = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const apiKey = req.headers['x-api-key'] as string;
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(400).json({
        error: 'BadRequest',
        message: 'Invalid Authorization header. Please provide Authorization: Bearer <token>',
      });
      return;
    }

    if (apiKey !== config.API_KEY) {
      res.status(401).json({
        error: 'Unauthorized',
        message: 'Unauthorized: Invalid API Key',
      });
      return;
    }

    const token = authHeader.split(' ')[1];

    if (!token || !apiKey || token.trim() === '' || apiKey.trim() === '') {
      res.status(400).json({
        error: 'BadRequest',
        message: 'Auth token and API key are required.',
      });
      return;
    }

    const userServiceUrl = config.USER_SERVICE_URL;
    if (!userServiceUrl) {
      logger.error('User service URL not configured');
      res.status(500).json({
        error: 'ConfigurationError',
        message: 'Authentication service not configured',
      });
      return;
    }

    const tokenHash = Buffer.from(token.slice(-20)).toString('hex');
    const cacheKey = `auth:${tokenHash}`;

    try {
      if (redisClient.isOpen) {
        const cachedAuth = await redisClient.get(cacheKey);
        if (cachedAuth) {
          const userData = JSON.parse(cachedAuth);
          (req as AuthenticatedRequest).user = userData;
          (req as AuthenticatedRequest).source = 'cache';

          logger.info('User authenticated from cache', {
            userId: userData.id,
            role: userData.role,
          });
          return next();
        }
      }
    } catch (cacheError) {
      logger.warn('Cache lookup failed, proceeding with user service', {
        error: cacheError instanceof Error ? cacheError.message : 'Unknown cache error',
      });
    }

    try {
      await axios.get(`${userServiceUrl}/health`, { timeout: 5000 });
    } catch (error) {
      logger.error('User service health check failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
        userServiceUrl,
      });
      res.status(503).json({
        error: 'ServiceUnavailable',
        message: 'Authentication service is currently unavailable',
      });
      return;
    }

    let result;
    try {
      result = await axios.get(`${userServiceUrl}/users/verify-token`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'x-api-key': apiKey,
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      });
    } catch (error) {
      const status = axios.isAxiosError(error) ? error.response?.status : 500;
      const responseData = axios.isAxiosError(error) ? error.response?.data : undefined;

      logger.error('User service verification failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
        status,
        data: responseData,
      });

      res.status(status || 401).json({
        error: 'AuthenticationError',
        message: responseData?.message || 'Failed to verify authentication token',
      });
      return;
    }

    if (result.status === 200 && result.data) {
      const userData = result.data as UserServiceResponse;

      if (!userData.user || !userData.user.id || !userData.user.email) {
        logger.error('Invalid user service response structure', {
          responseData: JSON.stringify(userData),
        });
        res.status(500).json({
          error: 'AuthenticationError',
          message: 'Invalid response from authentication service',
        });
        return;
      }

      const rolePermissions = userData.user.role?.role_permissions?.map((rp) => rp.permissions.title) || [];

      const userInfo = {
        id: userData.user.id,
        email: userData.user.email,
        type: (userData.user.role?.title.toLowerCase() === 'admin' ? 'admin' : 'user') as 'admin' | 'user',
        role: userData.user.role?.title || 'user',
        permissions: userData.user.permissions || [],
        rolePermissions,
      };

      (req as AuthenticatedRequest).user = userInfo;
      (req as AuthenticatedRequest).source = 'user-service';

      try {
        if (redisClient.isOpen) {
          await redisClient.setEx(cacheKey, 300, JSON.stringify(userInfo));
          logger.debug('User data cached successfully', { userId: userData.user.id });
        }
      } catch (cacheError) {
        logger.warn('Failed to cache user data', {
          error: cacheError instanceof Error ? cacheError.message : 'Unknown error',
          userId: userData.user.id,
        });
      }

      logger.info('User authenticated successfully', {
        userId: userData.user.id,
        role: userData.user.role?.title,
      });

      return next();
    } else {
      const errorMessage = result.data?.message || result.data?.error || 'Invalid or expired credentials';
      const responseStatus = result.status;

      logger.warn('Authentication rejected', {
        status: responseStatus,
        message: errorMessage,
      });

      if (responseStatus === 403) {
        res.status(403).json({
          error: 'Forbidden',
          message: errorMessage || 'Access denied.',
        });
      } else if (responseStatus === 401) {
        res.status(401).json({ error: 'Unauthorized', message: errorMessage });
      } else {
        res.status(responseStatus >= 400 && responseStatus < 500 ? responseStatus : 401).json({
          error: 'AuthenticationError',
          message: errorMessage,
        });
      }
      return;
    }
  } catch (error: unknown) {
    logger.error('Authentication failed', { error: error instanceof Error ? error.message : 'Unknown error' });

    if (axios.isAxiosError(error)) {
      if (error.response) {
        const statusCode = error.response.status;
        const errorMessage = error.response.data?.message || 'Authentication failed';
        res.status(statusCode >= 400 && statusCode < 500 ? statusCode : 500).json({
          error: 'AuthenticationError',
          message: errorMessage,
        });
      } else if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
        res.status(503).json({
          error: 'ServiceUnavailable',
          message: 'Authentication service unavailable',
        });
      } else if (error.code === 'ETIMEDOUT') {
        res.status(504).json({
          error: 'GatewayTimeout',
          message: 'Authentication service timeout',
        });
      } else {
        res.status(500).json({
          error: 'InternalServerError',
          message: 'Authentication error',
        });
      }
    } else {
      res.status(500).json({
        error: 'InternalServerError',
        message: 'Authentication error',
      });
    }
  }
};

export const requireRoles = (allowedRoles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authReq = req as AuthenticatedRequest;
    if (!authReq.user) {
      res.status(401).json({ error: 'Unauthorized', message: 'Authentication required' });
      return;
    }

    const userRole = authReq.user.role;
    const hasRequiredRole = allowedRoles.some((role) => role.toLowerCase() === userRole.toLowerCase());

    if (!hasRequiredRole) {
      logger.warn('Access denied', { userId: authReq.user.id, userRole, requiredRoles: allowedRoles });
      res.status(403).json({
        error: 'Forbidden',
        message: 'Access denied. Required roles: ' + allowedRoles.join(', ') + '. Your role: ' + userRole,
      });
      return;
    }

    next();
  };
};

export const requirePermissions = (requiredPermissions: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authReq = req as AuthenticatedRequest;
    if (!authReq.user) {
      res.status(401).json({ error: 'Unauthorized', message: 'Authentication required' });
      return;
    }

    const userPermissions = [...authReq.user.permissions, ...authReq.user.rolePermissions];
    const hasAllPermissions = requiredPermissions.every((permission) => userPermissions.includes(permission));

    if (!hasAllPermissions) {
      const missingPermissions = requiredPermissions.filter((permission) => !userPermissions.includes(permission));
      logger.warn('Access denied - insufficient permissions', {
        userId: authReq.user.id,
        missingPermissions,
      });
      res.status(403).json({
        error: 'Forbidden',
        message: 'Access denied. Missing permissions: ' + missingPermissions.join(', '),
      });
      return;
    }

    next();
  };
};

export const requireAdminOrSuperAdmin = requireRoles(['admin', 'super admin']);
export const requireAdmin = requireRoles(['admin']);
export const authenticate = authMiddleware;
export default authMiddleware;
