import jwt from 'jsonwebtoken';
import { buildApp } from '../src/app.js';
import type { CatalogUnit } from '../src/contexts/inventory/domain/armory-catalog.js';
import type { PaymentRequest, PaymentResult } from '../src/contexts/inventory/domain/payment-gateway.js';
import { InMemoryShopStore } from '../src/contexts/inventory/infrastructure/in-memory-shop.store.js';
import { CheckoutOrder } from '../src/contexts/inventory/use-cases/checkout-order.js';
import { EventHandlers } from '../src/contexts/inventory/use-cases/event-handlers.js';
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

// ---- Faux pour les tests du traitement des événements ----
export class FakeEventPublisher {
  events: { type: string; payload: Record<string, unknown>; requestId?: string }[] = [];

  async publish(type: string, payload: object, requestId?: string): Promise<void> {
    this.events.push({ type, payload: payload as Record<string, unknown>, requestId });
  }
}

export class FakeArmory {
  units = new Map<string, CatalogUnit>([
    ['u-knight', { id: 'u-knight', name: 'Chevalier', category: 'infantry', attack: 10, price: 100 }],
  ]);

  async getUnit(unitId: string): Promise<CatalogUnit | null> {
    return this.units.get(unitId) ?? null;
  }
}

export class FakePayment {
  status: 'SUCCEEDED' | 'FAILED' = 'SUCCEEDED';
  calls: PaymentRequest[] = [];

  async pay(request: PaymentRequest): Promise<PaymentResult> {
    this.calls.push(request);
    return { id: 'pay-1', status: this.status };
  }
}

export function makeShop() {
  const orders = new InMemoryOrderRepository();
  const inventory = new InMemoryInventoryRepository();
  const store = new InMemoryShopStore(orders, inventory);
  const events = new FakeEventPublisher();
  const armory = new FakeArmory();
  const payment = new FakePayment();
  const checkout = new CheckoutOrder(orders, inventory, store, armory, payment, events, STARTING_GOLD);
  const handlers = new EventHandlers(checkout, store, STARTING_GOLD);
  return { orders, inventory, store, events, armory, payment, handlers };
}

export function envelope(type: string, payload: object, id: string = crypto.randomUUID()) {
  return { id, type, occurredAt: new Date().toISOString(), requestId: 'req-1', payload };
}
