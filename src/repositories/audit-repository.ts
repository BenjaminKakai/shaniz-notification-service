import { prisma } from '../config/database';
import { AuditLog, Prisma } from '@prisma/client';
import { logger } from '../config/logger';

export class AuditRepository {
  async create(data: Prisma.AuditLogCreateInput): Promise<AuditLog> {
    try {
      return await prisma.auditLog.create({ data });
    } catch (error) {
      logger.error('Failed to create audit log', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async findByNotificationId(notificationId: string, limit: number = 50): Promise<AuditLog[]> {
    try {
      return await prisma.auditLog.findMany({
        where: { notificationId },
        orderBy: { timestamp: 'desc' },
        take: limit,
      });
    } catch (error) {
      logger.error('Failed to find audit logs by notification ID', {
        notificationId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async findByCorrelationId(correlationId: string): Promise<AuditLog[]> {
    try {
      return await prisma.auditLog.findMany({
        where: { correlationId },
        orderBy: { timestamp: 'asc' },
      });
    } catch (error) {
      logger.error('Failed to find audit logs by correlation ID', {
        correlationId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async findByAction(
    action: string,
    options: { limit?: number; offset?: number } = {}
  ): Promise<{ logs: AuditLog[]; total: number }> {
    const { limit = 50, offset = 0 } = options;

    try {
      const where: Prisma.AuditLogWhereInput = { action };

      const [logs, total] = await Promise.all([
        prisma.auditLog.findMany({
          where,
          orderBy: { timestamp: 'desc' },
          take: limit,
          skip: offset,
        }),
        prisma.auditLog.count({ where }),
      ]);

      return { logs, total };
    } catch (error) {
      logger.error('Failed to find audit logs by action', {
        action,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }
}

export const auditRepository = new AuditRepository();
