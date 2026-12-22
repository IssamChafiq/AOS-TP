import type { NextFunction, Request, Response } from 'express';
import { Histogram, Registry, collectDefaultMetrics } from 'prom-client';

// Un registre propre au service (pas celui par défaut)
const register = new Registry();
register.setDefaultLabels({ service: 'inventory' });

// Métriques système : CPU, mémoire, event loop...
collectDefaultMetrics({ register });

const httpDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'Durée des requêtes HTTP en secondes',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.01, 0.05, 0.1, 0.3, 0.5, 1, 2, 5],
  registers: [register],
});

// Mesure la durée de chaque requête (hors /metrics)
export function metricsMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (req.path === '/metrics') {
    next();
    return;
  }
  const end = httpDuration.startTimer();
  res.on('finish', () => {
    // Route avec motif (ex: /api/v1/units/:id) pour éviter un label par id
    const route = req.route ? req.baseUrl + String(req.route.path) : 'unmatched';
    end({ method: req.method, route, status_code: res.statusCode });
  });
  next();
}

// Lu directement par Prometheus
export async function metricsHandler(_req: Request, res: Response): Promise<void> {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
}
