import { z } from 'zod';

export const AddItemSchema = z.object({
  unitId: z.string().min(1, 'unitId is required'),
  qty: z.number().int().min(1).max(100),
});

export const UnitIdParamSchema = z.object({
  unitId: z.string().min(1, 'unitId must be specified'),
});

export const CheckoutSchema = z.object({
  simulate: z.enum(['fail']).optional(),
});
