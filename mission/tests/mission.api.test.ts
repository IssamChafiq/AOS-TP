import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { InventoryUnavailable } from '../src/contexts/mission/domain/mission.errors.js';
import { makeApp, tokenFor } from './helpers.js';

const bearer = (id: string, role: 'user' | 'admin' = 'user') => `Bearer ${tokenFor(id, role)}`;

describe('Territoires (publics)', () => {
  it('liste paginée sans jeton', async () => {
    const res = await request(makeApp().app).get('/api/v1/territories?page=1&pageSize=2');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(3);
    expect(res.body.items).toHaveLength(2);
    // tri par position : y puis x
    expect(res.body.items.map((t: { id: string }) => t.id)).toEqual(['t1', 't2']);
  });

  it('tri par défense', async () => {
    const res = await request(makeApp().app).get('/api/v1/territories?sort=defense');
    expect(res.body.items.map((t: { id: string }) => t.id)).toEqual(['t1', 't3', 't2']);
  });

  it('tri invalide : 400', async () => {
    const res = await request(makeApp().app).get('/api/v1/territories?sort=nimporte');
    expect(res.status).toBe(400);
    expect(res.body.errors).toBeDefined();
  });

  it('détail et 404', async () => {
    const { app } = makeApp();
    expect((await request(app).get('/api/v1/territories/t2')).body.name).toBe('Port');
    const res = await request(app).get('/api/v1/territories/inconnu');
    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toContain('application/problem+json');
  });
});

describe('POST /missions', () => {
  it('401 sans jeton', async () => {
    const res = await request(makeApp().app).post('/api/v1/missions').send({ territoryId: 't1' });
    expect(res.status).toBe(401);
  });

  it('400 si le corps est invalide', async () => {
    const res = await request(makeApp().app)
      .post('/api/v1/missions')
      .set('Authorization', bearer('u1'))
      .send({});
    expect(res.status).toBe(400);
    expect(res.body.errors).toBeDefined();
  });

  it('404 territoire inconnu', async () => {
    const res = await request(makeApp().app)
      .post('/api/v1/missions')
      .set('Authorization', bearer('u1'))
      .send({ territoryId: 'nope' });
    expect(res.status).toBe(404);
  });

  it('201 victoire : propriétaire, attaque décomptée, événement publié', async () => {
    const { app, data, publisher } = makeApp();
    // puissance 50 x 1.0 >= défense 40
    const res = await request(app)
      .post('/api/v1/missions')
      .set('Authorization', bearer('u1'))
      .set('X-Request-Id', 'req-1')
      .send({ territoryId: 't1' });
    expect(res.status).toBe(201);
    expect(res.headers.location).toBe(`/api/v1/missions/${res.body.id}`);
    expect(res.body.success).toBe(true);
    expect(res.body.report).toContain('Victoire sur Colline');
    expect(data.territories.get('t1')?.ownerId).toBe('u1');
    expect(data.players.get('u1')?.attacksLeft).toBe(1);
    expect(publisher.events).toHaveLength(1);
    expect(publisher.events[0]).toMatchObject({
      type: 'mission.resolved',
      requestId: 'req-1',
      payload: {
        missionId: res.body.id,
        userId: 'u1',
        territoryId: 't1',
        success: true,
        losses: [{ unitId: 'unit-1', qty: 1 }],
        loot: 20,
      },
    });
  });

  it('201 défaite : le territoire ne change pas', async () => {
    const { app, data } = makeApp();
    // défense 100 > puissance 50
    const res = await request(app)
      .post('/api/v1/missions')
      .set('Authorization', bearer('u1'))
      .send({ territoryId: 't2' });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(false);
    expect(res.body.loot).toBe(0);
    expect(data.territories.get('t2')?.ownerId).toBeNull();
    expect(data.players.get('u1')?.attacksLeft).toBe(1);
  });

  it('409 si on possède déjà le territoire', async () => {
    const { app } = makeApp();
    const attack = () =>
      request(app).post('/api/v1/missions').set('Authorization', bearer('u1')).send({ territoryId: 't1' });
    expect((await attack()).status).toBe(201);
    expect((await attack()).status).toBe(409);
  });

  it('on peut attaquer le territoire d un autre joueur', async () => {
    const { app, data } = makeApp();
    data.territories.get('t1')!.ownerId = 'autre';
    const res = await request(app)
      .post('/api/v1/missions')
      .set('Authorization', bearer('u1'))
      .send({ territoryId: 't1' });
    expect(res.status).toBe(201);
    expect(data.territories.get('t1')?.ownerId).toBe('u1');
  });

  it('409 quand il n y a plus d attaque', async () => {
    const { app } = makeApp({ attacksPerTurn: 2 });
    const attack = (id: string) =>
      request(app).post('/api/v1/missions').set('Authorization', bearer('u1')).send({ territoryId: id });
    expect((await attack('t1')).status).toBe(201);
    expect((await attack('t2')).status).toBe(201);
    const res = await attack('t3');
    expect(res.status).toBe(409);
    expect(res.body.type).toContain('no-attacks-left');
  });

  it('409 sans unités', async () => {
    const { app, gateway } = makeApp();
    gateway.inventory = { ...gateway.inventory, units: [], attackPower: 0 };
    const res = await request(app)
      .post('/api/v1/missions')
      .set('Authorization', bearer('u1'))
      .send({ territoryId: 't1' });
    expect(res.status).toBe(409);
    expect(res.body.type).toContain('no-units');
  });

  it('503 si inventory est indisponible', async () => {
    const { app, gateway } = makeApp();
    gateway.error = new InventoryUnavailable();
    const res = await request(app)
      .post('/api/v1/missions')
      .set('Authorization', bearer('u1'))
      .send({ territoryId: 't1' });
    expect(res.status).toBe(503);
    expect(res.headers['content-type']).toContain('application/problem+json');
  });
});

describe('Lecture des missions', () => {
  it('GET /missions : seulement les miennes', async () => {
    const { app } = makeApp();
    await request(app).post('/api/v1/missions').set('Authorization', bearer('u1')).send({ territoryId: 't1' });
    await request(app).post('/api/v1/missions').set('Authorization', bearer('u2')).send({ territoryId: 't3' });
    const res = await request(app).get('/api/v1/missions').set('Authorization', bearer('u1'));
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.items[0].userId).toBe('u1');
  });

  it('GET /missions/:id : 403 autre joueur, 200 admin, 404 inconnu', async () => {
    const { app } = makeApp();
    const created = await request(app)
      .post('/api/v1/missions')
      .set('Authorization', bearer('u1'))
      .send({ territoryId: 't1' });
    const url = `/api/v1/missions/${created.body.id}`;
    expect((await request(app).get(url).set('Authorization', bearer('u1'))).status).toBe(200);
    expect((await request(app).get(url).set('Authorization', bearer('u2'))).status).toBe(403);
    expect((await request(app).get(url).set('Authorization', bearer('root', 'admin'))).status).toBe(200);
    expect((await request(app).get('/api/v1/missions/inconnu').set('Authorization', bearer('u1'))).status).toBe(404);
  });
});

describe('Joueur et tours', () => {
  it('GET /players/me crée le joueur et calcule le revenu', async () => {
    const { app } = makeApp();
    const first = await request(app).get('/api/v1/players/me').set('Authorization', bearer('u1'));
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ userId: 'u1', turn: 1, attacksLeft: 2, incomePerTurn: 100, nextTurnAt: null });
    expect(first.body.territories).toEqual([]);

    await request(app).post('/api/v1/missions').set('Authorization', bearer('u1')).send({ territoryId: 't1' });
    const second = await request(app).get('/api/v1/players/me').set('Authorization', bearer('u1'));
    expect(second.body.territories).toHaveLength(1);
    expect(second.body.incomePerTurn).toBe(120);
    expect(second.body.attacksLeft).toBe(1);
  });

  it('POST /turns/end publie turn.ended, remet les attaques, puis 409 trop tôt', async () => {
    const { app, publisher, clock } = makeApp();
    await request(app).post('/api/v1/missions').set('Authorization', bearer('u1')).send({ territoryId: 't1' });
    const res = await request(app).post('/api/v1/turns/end').set('Authorization', bearer('u1'));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ turn: 2, income: 120, attacksLeft: 2 });
    const ended = publisher.events.find((e) => e.type === 'turn.ended');
    expect(ended?.payload).toEqual({ userId: 'u1', turn: 1, income: 120 });

    const again = await request(app).post('/api/v1/turns/end').set('Authorization', bearer('u1'));
    expect(again.status).toBe(409);
    expect(again.body.type).toContain('turn-too-soon');

    const me = await request(app).get('/api/v1/players/me').set('Authorization', bearer('u1'));
    expect(me.body.nextTurnAt).toBe(new Date(clock.now.getTime() + 30_000).toISOString());

    // 30 secondes plus tard c'est bon
    clock.now = new Date(clock.now.getTime() + 30_000);
    expect((await request(app).post('/api/v1/turns/end').set('Authorization', bearer('u1'))).status).toBe(200);
  });

  it('TURN_MIN_SECONDS à 0 : fins de tour enchaînées', async () => {
    const { app } = makeApp({ turnMinSeconds: 0 });
    const end = () => request(app).post('/api/v1/turns/end').set('Authorization', bearer('u1'));
    expect((await end()).status).toBe(200);
    expect((await end()).status).toBe(200);
  });

  it('401 sans jeton', async () => {
    expect((await request(makeApp().app).post('/api/v1/turns/end')).status).toBe(401);
    expect((await request(makeApp().app).get('/api/v1/players/me')).status).toBe(401);
  });
});
