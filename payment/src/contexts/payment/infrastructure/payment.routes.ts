import { Router } from 'express';
import { requireAuth, type AuthUser } from '../../../infrastructure/http/auth.middleware.js';
import { validate } from '../../../infrastructure/http/validate.js';
import type { PaymentUseCases } from '../use-cases/index.js';
import { CreatePaymentSchema, IdParamSchema, ListQuerySchema } from './payment.schemas.js';

export interface PaymentRouterOptions {
  useCases: PaymentUseCases;
  jwtSecret: string;
  jwtIssuer: string;
}

/**
 * Routeur des paiements (/api/v1/payments), toutes les routes demandent un JWT
 */
export function buildPaymentRouter(options: PaymentRouterOptions): Router {
  const router = Router();
  const { useCases } = options;
  router.use(requireAuth({ jwtSecret: options.jwtSecret, jwtIssuer: options.jwtIssuer }));

  const toJson = (p: { createdAt: Date }) => ({ ...p, createdAt: p.createdAt.toISOString() });

  router.post('/', validate(CreatePaymentSchema, 'body'), async (req, res, next) => {
    try {
      const user = res.locals.user as AuthUser;
      const { payment, created } = await useCases.createPayment.execute({
        ...res.locals.body,
        userId: user.id,
        requestId: String(req.id),
      });
      res
        .status(created ? 201 : 200)
        .location(`/api/v1/payments/${payment.id}`)
        .json(toJson(payment));
    } catch (err) {
      next(err);
    }
  });

  router.get('/', validate(ListQuerySchema, 'query'), async (_req, res, next) => {
    try {
      const result = await useCases.listPayments.execute(res.locals.query, res.locals.user);
      res.json({ ...result, items: result.items.map(toJson) });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id', validate(IdParamSchema, 'params'), async (_req, res, next) => {
    try {
      const payment = await useCases.getPayment.execute(res.locals.params.id, res.locals.user);
      res.json(toJson(payment));
    } catch (err) {
      next(err);
    }
  });

  return router;
}
