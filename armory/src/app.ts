import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { buildUnitRouter } from './contexts/unit/infrastructure/unit.routes.js';
import type { UnitUseCases } from './contexts/unit/use-cases/index.js';
import { errorHandler } from './infrastructure/http/error-handler.js';
import { requestId } from './infrastructure/http/request-id.js';
import { httpLogger } from './infrastructure/logger.js';
import { metricsHandler, metricsMiddleware } from './infrastructure/metrics.js';

export interface AppDeps {
  useCases: UnitUseCases;
  corsOrigins?: string;
  // Vérifie que la base répond (par défaut : toujours prêt, utile en test)
  checkReady?: () => Promise<void>;
}

/**
 * Fabrique de l'application Express pour le service Armory.
 * Assemble les middlewares de sécurité, les routes et le gestionnaire d'erreurs RFC 7807.
 */
export function buildApp(deps: AppDeps) {
  const app = express();

  // Id de requête puis logs HTTP
  app.use(requestId);
  app.use(httpLogger);
  app.use(metricsMiddleware);

  // Lu par Prometheus, avant le rate limit pour ne jamais recevoir de 429
  app.get('/metrics', metricsHandler);

  // En-têtes de sécurité HTTP
  app.use(helmet());

  // CORS
  const allowedOrigins =
    !deps.corsOrigins || deps.corsOrigins === '*'
      ? '*'
      : deps.corsOrigins.split(',').map((o) => o.trim());
  app.use(cors({ origin: allowedOrigins }));

  // Limite de requêtes (300 par minute)
  app.use(
    rateLimit({
      windowMs: 60 * 1000,
      limit: 300,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.use(express.json({ limit: '100kb' }));

  // Le service tourne (sans base de données)
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'armory' });
  });

  // Le service est prêt si la base répond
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

  // Routes publiques des unités
  app.use('/api/v1/units', buildUnitRouter({ useCases: deps.useCases }));

  // Gestionnaire d'erreurs global (RFC 7807)
  app.use(errorHandler);

  return app;
}
