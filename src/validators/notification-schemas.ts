import { z } from 'zod';
import { NotificationType, NotificationPriority, ChannelType } from '@prisma/client';

export const notificationTargetSchema = z.object({
  userId: z.string().uuid().optional(),
  audience: z
    .object({
      userIds: z.array(z.string().uuid()).optional(),
      segment: z.string().optional(),
      filters: z.record(z.unknown()).optional(),
    })
    .optional(),
});

export const notificationIntentSchema = z.object({
  eventId: z.string().min(1),
  notificationId: z.string().uuid().optional(),
  type: z.nativeEnum(NotificationType),
  target: notificationTargetSchema,
  priority: z.nativeEnum(NotificationPriority),
  payload: z.record(z.unknown()),
  metadata: z.record(z.unknown()).optional(),
  timestamp: z.coerce.date(),
  idempotencyKey: z.string().optional(),
  channels: z.array(z.nativeEnum(ChannelType)).optional(),
  templateId: z.string().uuid().optional(),
  scheduledAt: z.coerce.date().optional(),
});

export const createNotificationSchema = z.object({
  type: z.nativeEnum(NotificationType),
  userId: z.string().uuid().optional(),
  priority: z.nativeEnum(NotificationPriority).default(NotificationPriority.NORMAL),
  payload: z.record(z.unknown()),
  metadata: z.record(z.unknown()).optional(),
  channels: z.array(z.nativeEnum(ChannelType)).optional(),
  templateId: z.string().uuid().optional(),
  scheduledAt: z.string().datetime().optional(),
});

export const bulkNotificationSchema = z.object({
  type: z.nativeEnum(NotificationType),
  userIds: z.array(z.string().uuid()).min(1).max(1000),
  priority: z.nativeEnum(NotificationPriority).default(NotificationPriority.NORMAL),
  payload: z.record(z.unknown()),
  metadata: z.record(z.unknown()).optional(),
  channels: z.array(z.nativeEnum(ChannelType)).optional(),
  templateId: z.string().uuid().optional(),
});

export const notificationQuerySchema = z.object({
  userId: z.string().uuid().optional(),
  type: z.nativeEnum(NotificationType).optional(),
  status: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  limit: z.coerce.number().int().positive().max(100).default(20),
  offset: z.coerce.number().int().nonnegative().default(0),
});

export type NotificationIntentInput = z.infer<typeof notificationIntentSchema>;
export type CreateNotificationInput = z.infer<typeof createNotificationSchema>;
export type BulkNotificationInput = z.infer<typeof bulkNotificationSchema>;
export type NotificationQueryInput = z.infer<typeof notificationQuerySchema>;
