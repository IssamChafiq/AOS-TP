import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { buildApp } from '../src/app.js';
import { InMemoryUserRepository } from '../src/contexts/auth/infrastructure/in-memory-user.repository.js';
import { Argon2PasswordHasher } from '../src/contexts/auth/infrastructure/argon2-password-hasher.js';
import { JwtTokenIssuer } from '../src/contexts/auth/infrastructure/jwt-token-issuer.js';
import { RegisterUser } from '../src/contexts/auth/use-cases/register-user.js';
import { LoginUser } from '../src/contexts/auth/use-cases/login-user.js';
import { GetMe } from '../src/contexts/auth/use-cases/get-me.js';

function makeApp(checkReady?: () => Promise<void>) {
  const repo = new InMemoryUserRepository();
  const hasher = new Argon2PasswordHasher();
  const secret = 'super-secret-test-key-at-least-32-chars';
  const tokens = new JwtTokenIssuer(secret, 'polyshop-auth-test', 900);
  return buildApp({
    useCases: {
      registerUser: new RegisterUser(repo, hasher),
      loginUser: new LoginUser(repo, hasher, tokens),
      getMe: new GetMe(repo),
    },
    jwtSecret: secret,
    jwtIssuer: 'polyshop-auth-test',
    checkReady,
  });
}

describe('Santé et id de requête', () => {
  it('GET /health renvoie 200', async () => {
    const res = await request(makeApp()).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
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
