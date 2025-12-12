import { z } from 'zod';
import { NotificationType } from '@prisma/client';

export const createTemplateSchema = z.object({
  name: z.string().min(1).max(255),
  type: z.nativeEnum(NotificationType),
  version: z.number().int().positive().default(1),
  language: z.string().length(2).default('en'),
  smsTemplate: z.string().max(1600).optional(),
  emailSubject: z.string().max(255).optional(),
  emailTemplate: z.string().optional(),
  pushTitle: z.string().max(255).optional(),
  pushBody: z.string().max(4000).optional(),
  inAppTitle: z.string().max(255).optional(),
  inAppBody: z.string().optional(),
  webhookPayload: z.record(z.unknown()).optional(),
  variables: z.array(z.string()).optional(),
  isActive: z.boolean().default(true),
});

export const updateTemplateSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  smsTemplate: z.string().max(1600).optional(),
  emailSubject: z.string().max(255).optional(),
  emailTemplate: z.string().optional(),
  pushTitle: z.string().max(255).optional(),
  pushBody: z.string().max(4000).optional(),
  inAppTitle: z.string().max(255).optional(),
  inAppBody: z.string().optional(),
  webhookPayload: z.record(z.unknown()).optional(),
  variables: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
});

export const templateQuerySchema = z.object({
  type: z.nativeEnum(NotificationType).optional(),
  language: z.string().length(2).optional(),
  isActive: z.boolean().optional(),
  limit: z.coerce.number().int().positive().max(100).default(20),
  offset: z.coerce.number().int().nonnegative().default(0),
});

export type CreateTemplateInput = z.infer<typeof createTemplateSchema>;
export type UpdateTemplateInput = z.infer<typeof updateTemplateSchema>;
export type TemplateQueryInput = z.infer<typeof templateQuerySchema>;
