import type { Cart } from '../domain/cart.js';
import { CartItemNotFoundError } from '../domain/cart.errors.js';
import type { CartRepository } from '../domain/cart.repository.js';
import { GetCart } from './get-cart.js';

export class RemoveItem {
  private readonly getCart: GetCart;

  constructor(private readonly repo: CartRepository) {
    this.getCart = new GetCart(repo);
  }

  async execute(userId: string, unitId: string): Promise<Cart> {
    const cart = await this.getCart.execute(userId);
    if (!cart.items.some((i) => i.unitId === unitId)) throw new CartItemNotFoundError(unitId);
    cart.items = cart.items.filter((i) => i.unitId !== unitId);
    return this.repo.save(cart);
  }
}
