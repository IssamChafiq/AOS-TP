import type { Cart } from '../domain/cart.js';
import type { CartRepository } from '../domain/cart.repository.js';

/**
 * Renvoie le panier OPEN de l'utilisateur, ou en crée un s'il n'en a pas.
 */
export class GetCart {
  constructor(private readonly repo: CartRepository) {}

  async execute(userId: string): Promise<Cart> {
    return (await this.repo.findOpenByUser(userId)) ?? (await this.repo.create(userId));
  }
}
