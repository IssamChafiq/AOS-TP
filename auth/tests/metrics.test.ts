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

describe('Métriques Prometheus', () => {
  it('GET /metrics expose les métriques Prometheus', async () => {
    const app = makeApp();
    await request(app).get('/health');
    const res = await request(app).get('/metrics');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/plain');
    expect(res.text).toContain('http_request_duration_seconds');
    expect(res.text).toContain('process_cpu_seconds_total');
    expect(res.text).toContain('service="auth"');
  });
});
