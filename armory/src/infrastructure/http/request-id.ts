import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';

/**
 * Reprend l'en-tête x-request-id ou en génère un,
 * puis le renvoie dans la réponse (X-Request-Id).
 */
export const requestId: RequestHandler = (req, res, next) => {
  const header = req.headers['x-request-id'];
  const id = typeof header === 'string' && header !== '' ? header : randomUUID();
  req.id = id;
  res.setHeader('X-Request-Id', id);
  next();
};
