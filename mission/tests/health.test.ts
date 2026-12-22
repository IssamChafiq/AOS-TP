import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { makeApp } from './helpers.js';

describe('Santé et id de requête', () => {
  it('GET /health renvoie 200', async () => {
    const res = await request(makeApp().app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', service: 'mission' });
  });

  it('GET /ready renvoie 200 quand la base répond', async () => {
    const res = await request(makeApp({ checkReady: async () => {} }).app).get('/ready');
    expect(res.status).toBe(200);
  });

  it('GET /ready renvoie 503 problem+json quand la base échoue', async () => {
    const res = await request(
      makeApp({
        checkReady: async () => {
          throw new Error('db down');
        },
      }).app
    ).get('/ready');
    expect(res.status).toBe(503);
    expect(res.headers['content-type']).toContain('application/problem+json');
  });

  it('renvoie X-Request-Id reçu', async () => {
    const res = await request(makeApp().app).get('/health').set('X-Request-Id', 'abc-123');
    expect(res.headers['x-request-id']).toBe('abc-123');
  });
});
