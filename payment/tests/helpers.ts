import jwt from 'jsonwebtoken';
import { buildApp } from '../src/app.js';
import { InMemoryPaymentRepository } from '../src/contexts/payment/infrastructure/in-memory-payment.repository.js';
import { CreatePayment } from '../src/contexts/payment/use-cases/create-payment.js';
import { GetPayment } from '../src/contexts/payment/use-cases/get-payment.js';
import { ListPayments } from '../src/contexts/payment/use-cases/list-payments.js';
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

export function tokenFor(userId: string, role: 'user' | 'admin' = 'user'): string {
  return jwt.sign({ role }, secret, { subject: userId, issuer, algorithm: 'HS256', expiresIn: 900 });
}

export function makeApp(checkReady?: () => Promise<void>) {
  const repo = new InMemoryPaymentRepository();
  const publisher = new FakeEventPublisher();
  const app = buildApp({
    useCases: {
      createPayment: new CreatePayment(repo, publisher),
      getPayment: new GetPayment(repo),
      listPayments: new ListPayments(repo),
    },
    jwtSecret: secret,
    jwtIssuer: issuer,
    checkReady,
  });
  return { app, publisher };
}
