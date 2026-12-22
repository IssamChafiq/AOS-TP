import { Router } from 'express';
import { requireAuth, type AuthUser } from '../../../infrastructure/http/auth.middleware.js';
import { validate } from '../../../infrastructure/http/validate.js';
import type { Order } from '../domain/order.js';
import type { InventoryUseCases } from '../use-cases/index.js';
import { ListOrdersQuerySchema, OrderIdParamSchema } from './inventory.schemas.js';

export interface InventoryRouterOptions {
  useCases: InventoryUseCases;
  jwtSecret: string;
  jwtIssuer: string;
}

const orderToJson = (o: Order) => ({
  id: o.id,
  userId: o.userId,
  cartId: o.cartId,
  items: o.items,
  total: o.total,
  status: o.status,
  reason: o.reason,
  paymentId: o.paymentId,
  createdAt: o.createdAt.toISOString(),
  updatedAt: o.updatedAt.toISOString(),
});

/**
 * Routeur monté sur /api/v1 : commandes et inventaire, JWT obligatoire.
 */
export function buildInventoryRouter(options: InventoryRouterOptions): Router {
  const router = Router();
  const { useCases } = options;
  router.use(requireAuth({ jwtSecret: options.jwtSecret, jwtIssuer: options.jwtIssuer }));

  router.get('/orders', validate(ListOrdersQuerySchema, 'query'), async (_req, res, next) => {
    try {
      const user = res.locals.user as AuthUser;
      const { page, pageSize, sort } = res.locals.query;
      const result = await useCases.listOrders.execute(user.id, page, pageSize, sort);
      res.json({ ...result, items: result.items.map(orderToJson) });
    } catch (err) {
      next(err);
    }
  });

  // Avant /orders/:id sinon "me" serait pris pour un id
  router.get('/orders/me/summary', async (_req, res, next) => {
    try {
      const user = res.locals.user as AuthUser;
      res.json(await useCases.getOrderSummary.execute(user.id));
    } catch (err) {
      next(err);
    }
  });

  router.get('/orders/:id', validate(OrderIdParamSchema, 'params'), async (_req, res, next) => {
    try {
      const user = res.locals.user as AuthUser;
      res.json(orderToJson(await useCases.getOrder.execute(res.locals.params.id, user)));
    } catch (err) {
      next(err);
    }
  });

  router.get('/inventory/me', async (_req, res, next) => {
    try {
      const user = res.locals.user as AuthUser;
      res.json(await useCases.getInventory.execute(user.id));
    } catch (err) {
      next(err);
    }
  });

  return router;
}
