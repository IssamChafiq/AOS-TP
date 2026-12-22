import type { Cart } from './cart.js';

export interface CartRepository {
  findOpenByUser(userId: string): Promise<Cart | null>;
  // Crée un panier OPEN vide
  create(userId: string): Promise<Cart>;
  // Enregistre le statut et les articles du panier
  save(cart: Cart): Promise<Cart>;
}
