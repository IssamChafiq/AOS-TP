import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { makeApp, tokenFor, type FakeEventPublisher } from './helpers.js';

describe('Payment - API HTTP', () => {
  let app: ReturnType<typeof makeApp>['app'];
  let publisher: FakeEventPublisher;
  const bearer = (userId: string, role: 'user' | 'admin' = 'user') => ({
    Authorization: `Bearer ${tokenFor(userId, role)}`,
  });
  const pay = (userId: string, body: object, role: 'user' | 'admin' = 'user') =>
    request(app).post('/api/v1/payments').set(bearer(userId, role)).send(body);

  beforeEach(() => {
    ({ app, publisher } = makeApp());
  });

  describe('POST /api/v1/payments', () => {
    it('crée un paiement (201, Location, SUCCEEDED)', async () => {
      const res = await pay('u1', { referenceId: 'order-1', amountCents: 1500 });
      expect(res.status).toBe(201);
      expect(res.headers.location).toBe(`/api/v1/payments/${res.body.id}`);
      expect(res.body).toMatchObject({
        referenceId: 'order-1',
        userId: 'u1',
        amountCents: 1500,
        currency: 'EUR',
        status: 'SUCCEEDED',
      });
      expect(new Date(res.body.createdAt).toISOString()).toBe(res.body.createdAt);
    });

    it('publie payment.succeeded avec le bon payload', async () => {
      const res = await pay('u1', { referenceId: 'order-1', amountCents: 1500 });
      expect(publisher.events).toHaveLength(1);
      expect(publisher.events[0].type).toBe('payment.succeeded');
      expect(publisher.events[0].payload).toEqual({
        paymentId: res.body.id,
        referenceId: 'order-1',
        userId: 'u1',
        amountCents: 1500,
      });
      expect(publisher.events[0].requestId).toBeDefined();
    });

    it('rejoue la même référence : 200, même id, un seul événement', async () => {
      const first = await pay('u1', { referenceId: 'order-1', amountCents: 1500 });
      const second = await pay('u1', { referenceId: 'order-1', amountCents: 1500 });
      expect(second.status).toBe(200);
      expect(second.body.id).toBe(first.body.id);
      expect(publisher.events).toHaveLength(1);
    });

    it('simulate fail : FAILED et payment.failed', async () => {
      const res = await pay('u1', { referenceId: 'order-2', amountCents: 500, simulate: 'fail' });
      expect(res.status).toBe(201);
      expect(res.body.status).toBe('FAILED');
      expect(publisher.events[0].type).toBe('payment.failed');
      expect(publisher.events[0].payload).toMatchObject({ reason: 'SIMULATED_FAILURE' });
    });

    it('renvoie 401 sans token', async () => {
      const res = await request(app).post('/api/v1/payments').send({ referenceId: 'a', amountCents: 1 });
      expect(res.status).toBe(401);
      expect(res.headers['content-type']).toContain('application/problem+json');
    });

    it('renvoie 400 si amountCents <= 0', async () => {
      const res = await pay('u1', { referenceId: 'order-1', amountCents: 0 });
      expect(res.status).toBe(400);
      expect(res.headers['content-type']).toContain('application/problem+json');
      expect(res.body.errors).toBeInstanceOf(Array);
    });
  });

  describe('GET /api/v1/payments/:id', () => {
    it('propriétaire 200, autre utilisateur 403, admin 200, inconnu 404', async () => {
      const created = await pay('u1', { referenceId: 'order-1', amountCents: 1500 });
      const url = `/api/v1/payments/${created.body.id}`;

      expect((await request(app).get(url).set(bearer('u1'))).status).toBe(200);
      const other = await request(app).get(url).set(bearer('u2'));
      expect(other.status).toBe(403);
      expect(other.headers['content-type']).toContain('application/problem+json');
      expect((await request(app).get(url).set(bearer('boss', 'admin'))).status).toBe(200);
      const unknown = await request(app).get('/api/v1/payments/inconnu').set(bearer('u1'));
      expect(unknown.status).toBe(404);
      expect(unknown.headers['content-type']).toContain('application/problem+json');
    });
  });

  describe('GET /api/v1/payments', () => {
    beforeEach(async () => {
      await pay('u1', { referenceId: 'a', amountCents: 100 });
      await pay('u1', { referenceId: 'b', amountCents: 200 });
      await pay('u2', { referenceId: 'c', amountCents: 300 });
    });

    it('un utilisateur voit seulement ses paiements', async () => {
      const res = await request(app).get('/api/v1/payments').set(bearer('u1'));
      expect(res.status).toBe(200);
      expect(res.body.total).toBe(2);
      expect(res.body.page).toBe(1);
      expect(res.body.pageSize).toBe(20);
      expect(res.body.items.every((p: { userId: string }) => p.userId === 'u1')).toBe(true);
    });

    it('un admin voit tout', async () => {
      const res = await request(app).get('/api/v1/payments').set(bearer('boss', 'admin'));
      expect(res.body.total).toBe(3);
    });

    it('filtre par referenceId', async () => {
      const res = await request(app).get('/api/v1/payments?referenceId=b').set(bearer('u1'));
      expect(res.body.total).toBe(1);
      expect(res.body.items[0].referenceId).toBe('b');
    });

    it('refuse un pageSize > 100', async () => {
      const res = await request(app).get('/api/v1/payments?pageSize=101').set(bearer('u1'));
      expect(res.status).toBe(400);
    });
  });
});
