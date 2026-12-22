import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { buildMissionRouter } from './contexts/mission/infrastructure/mission.routes.js';
import type { MissionUseCases } from './contexts/mission/use-cases/index.js';
import { errorHandler } from './infrastructure/http/error-handler.js';
import { requestId } from './infrastructure/http/request-id.js';
import { httpLogger } from './infrastructure/logger.js';
import { metricsHandler, metricsMiddleware } from './infrastructure/metrics.js';

export interface AppDeps {
  useCases: MissionUseCases;
  jwtSecret: string;
  jwtIssuer: string;
  corsOrigins?: string;
  // Horloge injectée (fixe en test)
  now?: () => Date;
  // Vérifie que la base répond (par défaut : toujours prêt, utile en test)
  checkReady?: () => Promise<void>;
}

/**
 * Fabrique de l'application Express pour le service Mission.
 */
export function buildApp(deps: AppDeps) {
  const app = express();

  app.use(requestId);
  app.use(httpLogger);
  app.use(metricsMiddleware);

  // Lu par Prometheus, avant le rate limit pour ne jamais recevoir de 429
  app.get('/metrics', metricsHandler);
  app.use(helmet());

  const allowedOrigins =
    !deps.corsOrigins || deps.corsOrigins === '*'
      ? '*'
      : deps.corsOrigins.split(',').map((o) => o.trim());
  app.use(cors({ origin: allowedOrigins }));

  app.use(
    rateLimit({
      windowMs: 60 * 1000,
      limit: 300,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.use(express.json({ limit: '100kb' }));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'mission' });
  });

  app.get('/ready', async (req, res) => {
    try {
      await (deps.checkReady?.() ?? Promise.resolve());
      res.json({ status: 'ready' });
    } catch {
      res.status(503).type('application/problem+json').json({
        type: 'https://polyshop.fr/problems/not-ready',
        title: 'Service Unavailable',
        status: 503,
        detail: 'La base de données est injoignable',
        instance: req.originalUrl,
      });
    }
  });

  app.use(
    '/api/v1',
    buildMissionRouter({
      useCases: deps.useCases,
      jwtSecret: deps.jwtSecret,
      jwtIssuer: deps.jwtIssuer,
      now: deps.now ?? (() => new Date()),
    })
  );

  app.use(errorHandler);

  return app;
}
