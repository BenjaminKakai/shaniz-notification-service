import { z } from 'zod';

export const createUserPreferenceSchema = z.object({
  smsEnabled: z.boolean().optional(),
  emailEnabled: z.boolean().optional(),
  pushEnabled: z.boolean().optional(),
  inAppEnabled: z.boolean().optional(),
  webhookEnabled: z.boolean().optional(),
  quietHoursEnabled: z.boolean().optional(),
  quietHoursStart: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/).optional(),
  quietHoursEnd: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/).optional(),
  quietHoursTimezone: z.string().optional(),
  maxNotificationsPerHour: z.number().int().positive().optional(),
  maxNotificationsPerDay: z.number().int().positive().optional(),
  typePreferences: z.record(z.any()).optional(),
  language: z.string().optional(),
  optInFlag: z.boolean().optional(),
});

export const updateUserPreferenceSchema = z.object({
  smsEnabled: z.boolean().optional(),
  emailEnabled: z.boolean().optional(),
  pushEnabled: z.boolean().optional(),
  inAppEnabled: z.boolean().optional(),
  webhookEnabled: z.boolean().optional(),
  quietHoursEnabled: z.boolean().optional(),
  quietHoursStart: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/).optional().nullable(),
  quietHoursEnd: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/).optional().nullable(),
  quietHoursTimezone: z.string().optional().nullable(),
  maxNotificationsPerHour: z.number().int().positive().optional(),
  maxNotificationsPerDay: z.number().int().positive().optional(),
  typePreferences: z.record(z.any()).optional().nullable(),
  language: z.string().optional(),
  optInFlag: z.boolean().optional(),
});

export type CreateUserPreferenceInput = z.infer<typeof createUserPreferenceSchema>;
export type UpdateUserPreferenceInput = z.infer<typeof updateUserPreferenceSchema>;
