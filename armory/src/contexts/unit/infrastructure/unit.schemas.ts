import { z } from 'zod';
import { CATEGORIES } from '../domain/unit.js';

// Identifiant dans l'URL
export const IdParamSchema = z.object({
  id: z.string().min(1, 'id must be specified'),
});

// Paramètres de GET /units
export const ListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.enum(['name', 'price', 'attack']).default('name'),
  category: z.enum(CATEGORIES).optional(),
  q: z.string().optional(),
});

export type ListQuery = z.infer<typeof ListQuerySchema>;
