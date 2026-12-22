import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { makeApp, tokenFor, type FakeEventPublisher } from './helpers.js';

describe('Cart - API HTTP', () => {
  let app: ReturnType<typeof makeApp>['app'];
  let publisher: FakeEventPublisher;
  const auth = (userId: string) => ({ Authorization: `Bearer ${tokenFor(userId)}` });
  const add = (userId: string, unitId: string, qty: number) =>
    request(app).post('/api/v1/cart/items').set(auth(userId)).send({ unitId, qty });

  beforeEach(() => {
    ({ app, publisher } = makeApp());
  });

  it('GET /cart sans jeton renvoie 401', async () => {
    const res = await request(app).get('/api/v1/cart');
    expect(res.status).toBe(401);
    expect(res.headers['content-type']).toContain('application/problem+json');
  });

  it('GET /cart crée un panier vide', async () => {
    const res = await request(app).get('/api/v1/cart').set(auth('u1'));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ userId: 'u1', status: 'OPEN', items: [], total: 0 });
    expect(res.body.id).toBeDefined();
  });

  it('ajoute une unité et calcule le total', async () => {
    const res = await add('u1', 'u-knight', 2);
    expect(res.status).toBe(200);
    expect(res.body.items).toEqual([{ unitId: 'u-knight', name: 'Chevalier', qty: 2, price: 100 }]);
    expect(res.body.total).toBe(200);
  });

  it('additionne les quantités pour la même unité', async () => {
    await add('u1', 'u-knight', 2);
    const res = await add('u1', 'u-knight', 3);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].qty).toBe(5);
    expect(res.body.total).toBe(500);
  });

  it('plusieurs unités : le total est la somme', async () => {
    await add('u1', 'u-knight', 1);
    const res = await add('u1', 'u-archer', 2);
    expect(res.body.total).toBe(200);
  });

  it('unité inconnue : 404 problem+json', async () => {
    const res = await add('u1', 'nope', 1);
    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toContain('application/problem+json');
  });

  it('qty invalide : 400 avec errors', async () => {
    const res = await add('u1', 'u-knight', 0);
    expect(res.status).toBe(400);
    expect(res.body.errors).toBeDefined();
  });

  it('supprime un article', async () => {
    await add('u1', 'u-knight', 1);
    await add('u1', 'u-archer', 1);
    const res = await request(app).delete('/api/v1/cart/items/u-knight').set(auth('u1'));
    expect(res.status).toBe(200);
    expect(res.body.items.map((i: { unitId: string }) => i.unitId)).toEqual(['u-archer']);
    expect(res.body.total).toBe(50);
  });

  it('supprimer un article absent : 404', async () => {
    const res = await request(app).delete('/api/v1/cart/items/u-knight').set(auth('u1'));
    expect(res.status).toBe(404);
  });

  it('les paniers sont séparés par utilisateur', async () => {
    await add('u1', 'u-knight', 1);
    const res = await request(app).get('/api/v1/cart').set(auth('u2'));
    expect(res.body.items).toEqual([]);
  });

  describe('POST /api/v1/cart/checkout', () => {
    it('valide le panier, publie cart.checked_out et renvoie 202', async () => {
      await add('u1', 'u-knight', 2);
      await add('u1', 'u-archer', 1);
      const res = await request(app).post('/api/v1/cart/checkout').set(auth('u1')).send({});
      expect(res.status).toBe(202);
      expect(res.body.status).toBe('CHECKED_OUT');
      expect(publisher.events).toHaveLength(1);
      expect(publisher.events[0].type).toBe('cart.checked_out');
      expect(publisher.events[0].payload).toEqual({
        cartId: res.body.id,
        userId: 'u1',
        items: [
          { unitId: 'u-knight', qty: 2, price: 100 },
          { unitId: 'u-archer', qty: 1, price: 50 },
        ],
        total: 250,
      });
      expect(publisher.events[0].requestId).toBeDefined();
    });

    it('le GET suivant renvoie un nouveau panier vide', async () => {
      await add('u1', 'u-knight', 1);
      const done = await request(app).post('/api/v1/cart/checkout').set(auth('u1')).send({});
      const next = await request(app).get('/api/v1/cart').set(auth('u1'));
      expect(next.body.status).toBe('OPEN');
      expect(next.body.items).toEqual([]);
      expect(next.body.id).not.toBe(done.body.id);
    });

    it('simulate fail est ajouté au payload', async () => {
      await add('u1', 'u-knight', 1);
      await request(app).post('/api/v1/cart/checkout').set(auth('u1')).send({ simulate: 'fail' });
      expect(publisher.events[0].payload).toMatchObject({ simulate: 'fail' });
    });

    it('panier vide : 409 problem+json, aucun événement', async () => {
      const res = await request(app).post('/api/v1/cart/checkout').set(auth('u1')).send({});
      expect(res.status).toBe(409);
      expect(res.headers['content-type']).toContain('application/problem+json');
      expect(publisher.events).toHaveLength(0);
    });
  });
});
