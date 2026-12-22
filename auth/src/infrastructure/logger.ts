import { pinoHttp } from 'pino-http';
import { pino } from 'pino';
import type { RequestHandler } from 'express';

// En test on coupe les logs pour garder une sortie propre
const level = process.env.NODE_ENV === 'test' ? 'silent' : (process.env.LOG_LEVEL ?? 'info');

export const logger = pino({ level });

// Middleware de logs HTTP, l'id de requête vient du middleware request-id
export const httpLogger: RequestHandler = pinoHttp({
  logger,
  genReqId: (req) => String(req.id),
});
