import { Router } from 'express';
import { requireAuth, type AuthUser } from '../../../infrastructure/http/auth.middleware.js';
import { validate } from '../../../infrastructure/http/validate.js';
import { cartTotal, type Cart } from '../domain/cart.js';
import type { CartUseCases } from '../use-cases/index.js';
import { AddItemSchema, CheckoutSchema, UnitIdParamSchema } from './cart.schemas.js';

export interface CartRouterOptions {
  useCases: CartUseCases;
  jwtSecret: string;
  jwtIssuer: string;
}

const toJson = (cart: Cart) => ({
  id: cart.id,
  userId: cart.userId,
  status: cart.status,
  items: cart.items,
  total: cartTotal(cart),
  createdAt: cart.createdAt.toISOString(),
  updatedAt: cart.updatedAt.toISOString(),
});

/**
 * Routeur du panier (/api/v1/cart), toutes les routes demandent un JWT.
 * Le propriétaire du panier est l'utilisateur du jeton (sub).
 */
export function buildCartRouter(options: CartRouterOptions): Router {
  const router = Router();
  const { useCases } = options;
  router.use(requireAuth({ jwtSecret: options.jwtSecret, jwtIssuer: options.jwtIssuer }));

  router.get('/', async (_req, res, next) => {
    try {
      const user = res.locals.user as AuthUser;
      res.json(toJson(await useCases.getCart.execute(user.id)));
    } catch (err) {
      next(err);
    }
  });

  router.post('/items', validate(AddItemSchema, 'body'), async (req, res, next) => {
    try {
      const user = res.locals.user as AuthUser;
      const cart = await useCases.addItem.execute({
        userId: user.id,
        unitId: res.locals.body.unitId,
        qty: res.locals.body.qty,
        requestId: String(req.id),
      });
      res.json(toJson(cart));
    } catch (err) {
      next(err);
    }
  });

  router.delete('/items/:unitId', validate(UnitIdParamSchema, 'params'), async (_req, res, next) => {
    try {
      const user = res.locals.user as AuthUser;
      res.json(toJson(await useCases.removeItem.execute(user.id, res.locals.params.unitId)));
    } catch (err) {
      next(err);
    }
  });

  router.post('/checkout', validate(CheckoutSchema, 'body'), async (req, res, next) => {
    try {
      const user = res.locals.user as AuthUser;
      const cart = await useCases.checkout.execute({
        userId: user.id,
        simulate: res.locals.body.simulate,
        requestId: String(req.id),
      });
      res.status(202).json(toJson(cart));
    } catch (err) {
      next(err);
    }
  });

  return router;
}
