import jwt from 'jsonwebtoken';
import { buildApp } from '../src/app.js';
import type { ArmoryCatalog, CatalogUnit } from '../src/contexts/cart/domain/armory-catalog.js';
import { InMemoryCartRepository } from '../src/contexts/cart/infrastructure/in-memory-cart.repository.js';
import { AddItem } from '../src/contexts/cart/use-cases/add-item.js';
import { Checkout } from '../src/contexts/cart/use-cases/checkout.js';
import { GetCart } from '../src/contexts/cart/use-cases/get-cart.js';
import { RemoveItem } from '../src/contexts/cart/use-cases/remove-item.js';
import type { EventPublisher } from '../src/shared/event-publisher.js';

export const secret = 'super-secret-test-key-at-least-32-chars';
export const issuer = 'polyshop-auth-test';

export interface PublishedEvent {
  type: string;
  payload: object;
  requestId?: string;
}

export class FakeEventPublisher implements EventPublisher {
  events: PublishedEvent[] = [];

  async publish(type: string, payload: object, requestId?: string): Promise<void> {
    this.events.push({ type, payload, requestId });
  }
}

export class FakeArmoryCatalog implements ArmoryCatalog {
  units: CatalogUnit[] = [
    { id: 'u-knight', name: 'Chevalier', price: 100 },
    { id: 'u-archer', name: 'Archer', price: 50 },
  ];

  async getUnit(unitId: string): Promise<CatalogUnit | null> {
    return this.units.find((u) => u.id === unitId) ?? null;
  }
}

export function tokenFor(userId: string, role: 'user' | 'admin' = 'user'): string {
  return jwt.sign({ role }, secret, { subject: userId, issuer, algorithm: 'HS256', expiresIn: 900 });
}

export function makeApp(checkReady?: () => Promise<void>) {
  const repo = new InMemoryCartRepository();
  const publisher = new FakeEventPublisher();
  const catalog = new FakeArmoryCatalog();
  const app = buildApp({
    useCases: {
      getCart: new GetCart(repo),
      addItem: new AddItem(repo, catalog),
      removeItem: new RemoveItem(repo),
      checkout: new Checkout(repo, publisher),
    },
    jwtSecret: secret,
    jwtIssuer: issuer,
    checkReady,
  });
  return { app, publisher };
}
