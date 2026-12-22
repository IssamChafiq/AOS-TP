import { logger } from '../../../infrastructure/logger.js';
import type { EventPublisher } from '../../../shared/event-publisher.js';
import { cartTotal, type Cart } from '../domain/cart.js';
import { EmptyCartError } from '../domain/cart.errors.js';
import type { CartRepository } from '../domain/cart.repository.js';
import { GetCart } from './get-cart.js';

export interface CheckoutInput {
  userId: string;
  simulate?: 'fail';
  requestId?: string;
}

/**
 * Valide le panier : il passe en CHECKED_OUT et on publie cart.checked_out.
 * Si Redis tombe, le panier reste validé : on log seulement.
 */
export class Checkout {
  private readonly getCart: GetCart;

  constructor(
    private readonly repo: CartRepository,
    private readonly events: EventPublisher
  ) {
    this.getCart = new GetCart(repo);
  }

  async execute(input: CheckoutInput): Promise<Cart> {
    const cart = await this.getCart.execute(input.userId);
    if (cart.items.length === 0) throw new EmptyCartError();

    cart.status = 'CHECKED_OUT';
    const saved = await this.repo.save(cart);

    try {
      await this.events.publish(
        'cart.checked_out',
        {
          cartId: saved.id,
          userId: saved.userId,
          items: saved.items.map(({ unitId, qty, price }) => ({ unitId, qty, price })),
          total: cartTotal(saved),
          ...(input.simulate ? { simulate: input.simulate } : {}),
        },
        input.requestId
      );
    } catch (err) {
      logger.error({ err, cartId: saved.id }, 'Publication de l événement impossible');
    }

    return saved;
  }
}
