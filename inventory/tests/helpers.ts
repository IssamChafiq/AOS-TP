import jwt from 'jsonwebtoken';
import { buildApp } from '../src/app.js';
import type { Order } from '../src/contexts/inventory/domain/order.js';
import { InMemoryInventoryRepository } from '../src/contexts/inventory/infrastructure/in-memory-inventory.repository.js';
import { InMemoryOrderRepository } from '../src/contexts/inventory/infrastructure/in-memory-order.repository.js';
import { GetInventory } from '../src/contexts/inventory/use-cases/get-inventory.js';
import { GetOrder, GetOrderSummary, ListOrders } from '../src/contexts/inventory/use-cases/orders.js';

export const secret = 'super-secret-test-key-at-least-32-chars';
export const issuer = 'polyshop-auth-test';
export const STARTING_GOLD = 1000;

export function tokenFor(userId: string, role: 'user' | 'admin' = 'user'): string {
  return jwt.sign({ role }, secret, { subject: userId, issuer, algorithm: 'HS256', expiresIn: 900 });
}

export function makeOrder(overrides: Partial<Order> = {}): Order {
  const now = new Date();
  return {
    id: crypto.randomUUID(),
    userId: 'user-1',
    cartId: crypto.randomUUID(),
    items: [{ unitId: 'u-knight', name: 'Chevalier', attack: 10, qty: 2, price: 100 }],
    total: 200,
    status: 'PENDING',
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

export function makeApp(checkReady?: () => Promise<void>) {
  const orders = new InMemoryOrderRepository();
  const inventory = new InMemoryInventoryRepository();
  const app = buildApp({
    useCases: {
      listOrders: new ListOrders(orders),
      getOrder: new GetOrder(orders),
      getOrderSummary: new GetOrderSummary(orders),
      getInventory: new GetInventory(inventory, STARTING_GOLD),
    },
    jwtSecret: secret,
    jwtIssuer: issuer,
    checkReady,
  });
  return { app, orders, inventory };
}
