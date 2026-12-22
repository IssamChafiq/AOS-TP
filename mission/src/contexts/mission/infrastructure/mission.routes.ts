import { Router } from 'express';
import { requireAuth, type AuthUser } from '../../../infrastructure/http/auth.middleware.js';
import { validate } from '../../../infrastructure/http/validate.js';
import type { Mission } from '../domain/mission.js';
import type { MissionUseCases } from '../use-cases/index.js';
import {
  CreateMissionBodySchema,
  IdParamSchema,
  ListMissionsQuerySchema,
  ListTerritoriesQuerySchema,
} from './mission.schemas.js';

export interface MissionRouterOptions {
  useCases: MissionUseCases;
  jwtSecret: string;
  jwtIssuer: string;
  now: () => Date;
}

const missionToJson = (m: Mission) => ({ ...m, createdAt: m.createdAt.toISOString() });

/**
 * Routeur monté sur /api/v1 : territoires publics, le reste demande un JWT.
 */
export function buildMissionRouter(options: MissionRouterOptions): Router {
  const router = Router();
  const { useCases, now } = options;
  const auth = requireAuth({ jwtSecret: options.jwtSecret, jwtIssuer: options.jwtIssuer });

  router.get('/territories', validate(ListTerritoriesQuerySchema, 'query'), async (_req, res, next) => {
    try {
      res.json(await useCases.listTerritories.execute(res.locals.query));
    } catch (err) {
      next(err);
    }
  });

  router.get('/territories/:id', validate(IdParamSchema, 'params'), async (_req, res, next) => {
    try {
      res.json(await useCases.getTerritory.execute(res.locals.params.id));
    } catch (err) {
      next(err);
    }
  });

  router.post('/missions', auth, validate(CreateMissionBodySchema), async (req, res, next) => {
    try {
      const user = res.locals.user as AuthUser;
      const mission = await useCases.createMission.execute({
        userId: user.id,
        authorization: req.headers.authorization as string,
        requestId: req.id as string,
        territoryId: res.locals.body.territoryId,
      });
      res.status(201).location(`/api/v1/missions/${mission.id}`).json(missionToJson(mission));
    } catch (err) {
      next(err);
    }
  });

  router.get('/missions', auth, validate(ListMissionsQuerySchema, 'query'), async (_req, res, next) => {
    try {
      const user = res.locals.user as AuthUser;
      const { page, pageSize } = res.locals.query;
      const result = await useCases.listMissions.execute(user.id, page, pageSize);
      res.json({ ...result, items: result.items.map(missionToJson) });
    } catch (err) {
      next(err);
    }
  });

  router.get('/missions/:id', auth, validate(IdParamSchema, 'params'), async (_req, res, next) => {
    try {
      const user = res.locals.user as AuthUser;
      res.json(missionToJson(await useCases.getMission.execute(res.locals.params.id, user)));
    } catch (err) {
      next(err);
    }
  });

  router.get('/players/me', auth, async (_req, res, next) => {
    try {
      const user = res.locals.user as AuthUser;
      res.json(await useCases.getPlayer.execute(user.id, now()));
    } catch (err) {
      next(err);
    }
  });

  router.post('/turns/end', auth, async (req, res, next) => {
    try {
      const user = res.locals.user as AuthUser;
      res.json(await useCases.endTurn.execute(user.id, now(), req.id as string));
    } catch (err) {
      next(err);
    }
  });

  return router;
}
