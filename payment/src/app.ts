import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { buildPaymentRouter } from './contexts/payment/infrastructure/payment.routes.js';
import type { PaymentUseCases } from './contexts/payment/use-cases/index.js';
import { errorHandler } from './infrastructure/http/error-handler.js';
import { requestId } from './infrastructure/http/request-id.js';
import { httpLogger } from './infrastructure/logger.js';
import { metricsHandler, metricsMiddleware } from './infrastructure/metrics.js';

export interface AppDeps {
  useCases: PaymentUseCases;
  jwtSecret: string;
  jwtIssuer: string;
  corsOrigins?: string;
  // Vérifie que la base répond (par défaut : toujours prêt, utile en test)
  checkReady?: () => Promise<void>;
}

/**
 * Fabrique de l'application Express pour le service Payment.
 * Assemble les middlewares de sécurité (Helmet, CORS, Rate Limit),
 * les routes métier et le gestionnaire d'erreurs RFC 7807.
 */
export function buildApp(deps: AppDeps) {
  const app = express();

  // Id de requête puis logs HTTP
  app.use(requestId);
  app.use(httpLogger);
  app.use(metricsMiddleware);

  // Lu par Prometheus, avant le rate limit pour ne jamais recevoir de 429
  app.get('/metrics', metricsHandler);

  // En-têtes de sécurité HTTP (Protection XSS, Clickjacking, MIME sniffing, etc.)
  app.use(helmet());

  // Gestion du Cross-Origin Resource Sharing (CORS)
  const allowedOrigins =
    !deps.corsOrigins || deps.corsOrigins === '*'
      ? '*'
      : deps.corsOrigins.split(',').map((o) => o.trim());
  app.use(cors({ origin: allowedOrigins }));

  // Protection contre le déni de service et le bruteforce (Rate Limiting)
  app.use(
    rateLimit({
      windowMs: 60 * 1000, // 1 minute
      limit: 300, // 300 requêtes maximum par minute
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  // Parsing JSON avec limite de charge utile stricte
  app.use(express.json({ limit: '100kb' }));

  // Le service tourne (sans base de données)
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'payment' });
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

  // Montage des routes des paiements
  app.use(
    '/api/v1/payments',
    buildPaymentRouter({
      useCases: deps.useCases,
      jwtSecret: deps.jwtSecret,
      jwtIssuer: deps.jwtIssuer,
    })
  );

  // Gestionnaire d'erreurs global (RFC 7807)
  app.use(errorHandler);

  return app;
}
