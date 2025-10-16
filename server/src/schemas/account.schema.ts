import { z } from 'zod';

export const createAccountSchema = z.object({
  handle: z.string().trim().min(1, 'handle is required'),
  displayName: z.string().trim().min(1).optional(),
});

export const listAccountsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

export const metricsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(500).optional(),
  startDate: z
    .string()
    .datetime()
    .optional(),
  endDate: z
    .string()
    .datetime()
    .optional(),
});

export const accountIdParamSchema = z.object({
  id: z.string().min(1),
});

export type CreateAccountInput = z.infer<typeof createAccountSchema>;
export type ListAccountsQuery = z.infer<typeof listAccountsQuerySchema>;
export type MetricsQuery = z.infer<typeof metricsQuerySchema>;
