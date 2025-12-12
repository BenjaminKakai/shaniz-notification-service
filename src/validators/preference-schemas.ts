import { z } from 'zod';
import { NotificationType } from '@prisma/client';

export const quietHoursSchema = z.object({
  enabled: z.boolean(),
  start: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
  end: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
  timezone: z.string().default('UTC'),
});

export const channelPreferencesSchema = z.object({
  smsEnabled: z.boolean().default(true),
  emailEnabled: z.boolean().default(true),
  pushEnabled: z.boolean().default(true),
  inAppEnabled: z.boolean().default(true),
  webhookEnabled: z.boolean().default(false),
});

export const createUserPreferenceSchema = z.object({
  userId: z.string().uuid(),
  smsEnabled: z.boolean().optional(),
  emailEnabled: z.boolean().optional(),
  pushEnabled: z.boolean().optional(),
  inAppEnabled: z.boolean().optional(),
  webhookEnabled: z.boolean().optional(),
  quietHoursEnabled: z.boolean().optional(),
  quietHoursStart: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/).optional(),
  quietHoursEnd: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/).optional(),
  quietHoursTimezone: z.string().optional(),
  maxNotificationsPerHour: z.number().int().positive().max(1000).optional(),
  maxNotificationsPerDay: z.number().int().positive().max(10000).optional(),
  typePreferences: z.record(z.nativeEnum(NotificationType), channelPreferencesSchema).optional(),
});

export const updateUserPreferenceSchema = createUserPreferenceSchema.partial().omit({ userId: true });

export type CreateUserPreferenceInput = z.infer<typeof createUserPreferenceSchema>;
export type UpdateUserPreferenceInput = z.infer<typeof updateUserPreferenceSchema>;
export type QuietHoursInput = z.infer<typeof quietHoursSchema>;
export type ChannelPreferencesInput = z.infer<typeof channelPreferencesSchema>;
