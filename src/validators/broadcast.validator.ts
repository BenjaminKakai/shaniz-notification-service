import { z } from 'zod';

export const audienceSchema = z
  .object({
    user_ids: z.array(z.string()).min(1).optional(),
    gender: z.enum(['male', 'female', 'other']).optional(),
    country: z.string().optional(),
    city: z.string().optional(),
    town: z.string().optional(),
    account_status: z.enum(['active', 'inactive', 'suspended']).optional(),
    kyc_level: z.enum(['basic', 'intermediate', 'advanced']).optional(),
  })
  .optional()
  .default({});

export const createBroadcastSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  templateId: z.string().uuid('Template ID must be a valid UUID'),
  channel: z.enum(['SMS', 'EMAIL', 'PUSH', 'IN_APP'], {
    errorMap: () => ({ message: 'Channel must be SMS, EMAIL, PUSH, or IN_APP' }),
  }),
  scheduledAt: z.string().datetime().or(z.date()),
  audience: audienceSchema,
  priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'CRITICAL']).default('NORMAL'),
  payload: z.record(z.any()).optional().default({}),
});

export const updateBroadcastSchema = z.object({
  title: z.string().min(1).optional(),
  templateId: z.string().uuid().optional(),
  channel: z.enum(['SMS', 'EMAIL', 'PUSH', 'IN_APP']).optional(),
  scheduledAt: z.string().datetime().or(z.date()).optional(),
  audience: audienceSchema,
  priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'CRITICAL']).optional(),
  payload: z.record(z.any()).optional(),
});

export const rescheduleBroadcastSchema = z.object({
  scheduledAt: z.string().datetime().or(z.date()),
});

export const getBroadcastsSchema = z.object({
  status: z.enum(['SCHEDULED', 'PAUSED', 'SENT', 'FAILED', 'CANCELLED']).optional(),
  channel: z.enum(['SMS', 'EMAIL', 'PUSH', 'IN_APP']).optional(),
  limit: z.string().transform(Number).optional(),
  offset: z.string().transform(Number).optional(),
});

export type CreateBroadcastInput = z.infer<typeof createBroadcastSchema>;
export type UpdateBroadcastInput = z.infer<typeof updateBroadcastSchema>;
export type RescheduleBroadcastInput = z.infer<typeof rescheduleBroadcastSchema>;
export type GetBroadcastsQuery = z.infer<typeof getBroadcastsSchema>;
