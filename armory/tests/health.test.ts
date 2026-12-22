import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { buildApp } from '../src/app.js';
import { InMemoryUnitRepository } from '../src/contexts/unit/infrastructure/in-memory-unit.repository.js';
import { GetUnit } from '../src/contexts/unit/use-cases/get-unit.js';
import { ListUnits } from '../src/contexts/unit/use-cases/list-units.js';

function makeApp(checkReady?: () => Promise<void>) {
  const repo = new InMemoryUnitRepository();
  return buildApp({
    useCases: { getUnit: new GetUnit(repo), listUnits: new ListUnits(repo) },
    checkReady,
  });
}

describe('Santé et id de requête', () => {
  it('GET /health renvoie 200', async () => {
    const res = await request(makeApp()).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', service: 'armory' });
  });

  it('GET /ready renvoie 200 quand la base répond', async () => {
    const res = await request(makeApp(async () => {})).get('/ready');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ready');
  });

  it('GET /ready renvoie 503 problem+json quand la base échoue', async () => {
    const res = await request(
      makeApp(async () => {
        throw new Error('db down');
      })
    ).get('/ready');
    expect(res.status).toBe(503);
    expect(res.headers['content-type']).toContain('application/problem+json');
    expect(res.body.status).toBe(503);
  });

  it('renvoie X-Request-Id reçu', async () => {
    const res = await request(makeApp()).get('/health').set('X-Request-Id', 'abc-123');
    expect(res.headers['x-request-id']).toBe('abc-123');
  });

  it('génère X-Request-Id si absent', async () => {
    const res = await request(makeApp()).get('/health');
    expect(res.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });
});
