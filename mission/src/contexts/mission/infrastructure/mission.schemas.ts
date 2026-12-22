import { z } from 'zod';

export const IdParamSchema = z.object({
  id: z.string().min(1, 'id must be specified'),
});

export const ListTerritoriesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.enum(['position', 'name', 'defense', 'income']).default('position'),
});

export const ListMissionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const CreateMissionBodySchema = z.object({
  territoryId: z.string().min(1, 'territoryId is required'),
});
