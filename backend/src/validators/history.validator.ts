import { z } from 'zod';

export const listHistorySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().min(1).optional(),
  status: z.enum(['valid', 'invalid', 'unreachable']).optional(),
});

export const historyIdSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid history id'),
});

export type ListHistoryQuery = z.infer<typeof listHistorySchema>;
export type HistoryIdParam = z.infer<typeof historyIdSchema>;
