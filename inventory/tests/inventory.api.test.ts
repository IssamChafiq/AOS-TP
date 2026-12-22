import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { makeApp, makeOrder, STARTING_GOLD, tokenFor } from './helpers.js';

const auth = (id: string, role: 'user' | 'admin' = 'user') => ({
  Authorization: `Bearer ${tokenFor(id, role)}`,
});

describe('Authentification', () => {
  it('renvoie 401 sans token', async () => {
    const { app } = makeApp();
    for (const path of ['/api/v1/orders', '/api/v1/orders/me/summary', '/api/v1/inventory/me']) {
      const res = await request(app).get(path);
      expect(res.status).toBe(401);
      expect(res.headers['content-type']).toContain('application/problem+json');
    }
  });
});

describe('GET /api/v1/inventory/me', () => {
  it('crée le portefeuille avec le or de départ', async () => {
    const { app } = makeApp();
    const res = await request(app).get('/api/v1/inventory/me').set(auth('user-1'));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ userId: 'user-1', gold: STARTING_GOLD, units: [], attackPower: 0 });
    const again = await request(app).get('/api/v1/inventory/me').set(auth('user-1'));
    expect(again.body.gold).toBe(STARTING_GOLD);
  });

  it('liste les unités possédées et calcule attackPower', async () => {
    const { app, inventory } = makeApp();
    inventory.seedUnits('user-1', [
      { unitId: 'u-knight', name: 'Chevalier', category: 'melee', attack: 10, qty: 2 },
      { unitId: 'u-archer', name: 'Archer', category: 'ranged', attack: 4, qty: 3 },
      { unitId: 'u-old', name: 'Ancien', category: 'melee', attack: 99, qty: 0 },
    ]);
    const res = await request(app).get('/api/v1/inventory/me').set(auth('user-1'));
    expect(res.body.units).toHaveLength(2);
    expect(res.body.attackPower).toBe(32);
  });
});

describe('GET /api/v1/orders', () => {
  it('renvoie seulement mes commandes, paginées', async () => {
    const { app, orders } = makeApp();
    for (let i = 0; i < 3; i++) await orders.save(makeOrder({ userId: 'user-1' }));
    await orders.save(makeOrder({ userId: 'user-2' }));
    const res = await request(app).get('/api/v1/orders?page=1&pageSize=2').set(auth('user-1'));
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(2);
    expect(res.body).toMatchObject({ page: 1, pageSize: 2, total: 3 });
    const page2 = await request(app).get('/api/v1/orders?page=2&pageSize=2').set(auth('user-1'));
    expect(page2.body.items).toHaveLength(1);
  });

  it('trie par total décroissant', async () => {
    const { app, orders } = makeApp();
    await orders.save(makeOrder({ total: 10 }));
    await orders.save(makeOrder({ total: 500 }));
    const res = await request(app).get('/api/v1/orders?sort=total').set(auth('user-1'));
    expect(res.body.items.map((o: { total: number }) => o.total)).toEqual([500, 10]);
  });

  it('refuse un pageSize trop grand', async () => {
    const { app } = makeApp();
    const res = await request(app).get('/api/v1/orders?pageSize=101').set(auth('user-1'));
    expect(res.status).toBe(400);
  });
});

describe('GET /api/v1/orders/:id', () => {
  it('propriétaire 200, autre 403, admin 200, inconnu 404', async () => {
    const { app, orders } = makeApp();
    const order = await orders.save(makeOrder({ userId: 'user-1' }));
    const url = `/api/v1/orders/${order.id}`;
    const owner = await request(app).get(url).set(auth('user-1'));
    expect(owner.status).toBe(200);
    expect(owner.body.id).toBe(order.id);
    expect((await request(app).get(url).set(auth('user-2'))).status).toBe(403);
    expect((await request(app).get(url).set(auth('admin-1', 'admin'))).status).toBe(200);
    expect((await request(app).get('/api/v1/orders/inconnu').set(auth('user-1'))).status).toBe(404);
  });
});

describe('GET /api/v1/orders/me/summary', () => {
  it('compte par statut et somme les dépenses', async () => {
    const { app, orders } = makeApp();
    await orders.save(makeOrder({ status: 'PENDING', total: 10 }));
    await orders.save(makeOrder({ status: 'PAID', total: 100 }));
    await orders.save(makeOrder({ status: 'DELIVERED', total: 50 }));
    await orders.save(makeOrder({ status: 'CANCELLED', total: 70 }));
    await orders.save(makeOrder({ userId: 'user-2', status: 'PAID', total: 999 }));
    const res = await request(app).get('/api/v1/orders/me/summary').set(auth('user-1'));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      totalOrders: 4,
      byStatus: { PENDING: 1, PAID: 1, DELIVERED: 1, CANCELLED: 1 },
      totalSpent: 150,
    });
  });
});
