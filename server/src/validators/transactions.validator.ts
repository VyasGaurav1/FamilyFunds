import { z } from 'zod';

export const CREDIT_CATEGORIES = [
  'Allowance', 'Gift', 'Salary', 'Scholarship', 'Refund', 'Prize', 'Other'
] as const;

export const DEBIT_CATEGORIES = [
  'Food', 'Travel', 'Education', 'Shopping', 'Entertainment', 'Medical', 'Fuel', 'Other'
] as const;

export const ALL_CATEGORIES = [...CREDIT_CATEGORIES, ...DEBIT_CATEGORIES] as const;

export const createTransactionSchema = z.object({
  childId: z.string().uuid('Invalid child ID'),
  type: z.enum(['CREDIT', 'DEBIT']),
  amount: z.number().positive('Amount must be greater than 0').max(10000000, 'Amount too large'),
  category: z.string().min(1, 'Category is required'),
  description: z.string().min(1, 'Description is required').max(500),
  note: z.string().max(1000).optional().nullable(),
});

export const transactionQuerySchema = z.object({
  search: z.string().optional(),
  category: z.string().optional(),
  type: z.enum(['CREDIT', 'DEBIT']).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 20)),
});

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
export type TransactionQueryInput = z.infer<typeof transactionQuerySchema>;
