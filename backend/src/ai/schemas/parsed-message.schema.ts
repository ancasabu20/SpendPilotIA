import { z } from 'zod';

export const ParsedFinanceMessageSchema = z.object({
  intent: z.enum(['TRANSACTION', 'BILL', 'QUERY', 'UNKNOWN']),
  transactionType: z.enum(['EXPENSE', 'INCOME']).nullable(),
  amount: z.number().nullable(),
  category: z.string().nullable(),
  description: z.string().nullable(),
  dueDay: z.number().int().nullable(),
});

export type ParsedFinanceMessage = z.infer<typeof ParsedFinanceMessageSchema>;