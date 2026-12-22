import { z } from 'zod';

export const CreatePaymentSchema = z.object({
  referenceId: z.string().min(1, 'referenceId is required'),
  amountCents: z.number().int().positive(),
  currency: z.string().min(1).default('EUR'),
  simulate: z.enum(['succeed', 'fail']).optional(),
});

export const IdParamSchema = z.object({
  id: z.string().min(1, 'id must be specified'),
});

export const ListQuerySchema = z.object({
  referenceId: z.string().min(1).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
