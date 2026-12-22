import { createHash } from 'node:crypto';
import { Router } from 'express';
import { validate } from '../../../infrastructure/http/validate.js';
import type { UnitUseCases } from '../use-cases/index.js';
import { IdParamSchema, ListQuerySchema } from './unit.schemas.js';

export interface UnitRouterOptions {
  useCases: UnitUseCases;
}

/**
 * Routeur des unités (/api/v1/units) : lecture seule et public.
 */
export function buildUnitRouter(options: UnitRouterOptions): Router {
  const router = Router();
  const { useCases } = options;

  // Liste paginée (GET /)
  router.get('/', validate(ListQuerySchema, 'query'), async (_req, res, next) => {
    try {
      const page = await useCases.listUnits.execute(res.locals.query);
      res.status(200).json(page);
    } catch (err) {
      next(err);
    }
  });

  // Une unité par id (GET /:id), avec ETag pour le cache (304)
  router.get('/:id', validate(IdParamSchema, 'params'), async (_req, res, next) => {
    try {
      const unit = await useCases.getUnit.execute(res.locals.params.id);
      const hash = createHash('sha1').update(JSON.stringify(unit)).digest('hex');
      res.set('ETag', `"${hash}"`);
      res.status(200).json(unit);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
