import { z } from 'zod';

export const ListOrdersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.enum(['createdAt', 'total']).default('createdAt'),
});

export const OrderIdParamSchema = z.object({
  id: z.string().min(1, 'id is required'),
});
