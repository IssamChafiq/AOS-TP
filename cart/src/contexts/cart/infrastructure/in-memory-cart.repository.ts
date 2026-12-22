import { randomUUID } from 'node:crypto';
import type { Cart } from '../domain/cart.js';
import type { CartRepository } from '../domain/cart.repository.js';

export class InMemoryCartRepository implements CartRepository {
  private carts: Cart[] = [];

  async findOpenByUser(userId: string): Promise<Cart | null> {
    const cart = this.carts.find((c) => c.userId === userId && c.status === 'OPEN');
    return cart ? structuredClone(cart) : null;
  }

  async create(userId: string): Promise<Cart> {
    const now = new Date();
    const cart: Cart = { id: randomUUID(), userId, status: 'OPEN', items: [], createdAt: now, updatedAt: now };
    this.carts.push(cart);
    return structuredClone(cart);
  }

  async save(cart: Cart): Promise<Cart> {
    const saved = { ...structuredClone(cart), updatedAt: new Date() };
    const index = this.carts.findIndex((c) => c.id === cart.id);
    if (index >= 0) this.carts[index] = saved;
    else this.carts.push(saved);
    return structuredClone(saved);
  }
}
