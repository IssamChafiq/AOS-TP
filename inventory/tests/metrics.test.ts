import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { makeApp } from './helpers.js';

describe('Métriques Prometheus', () => {
  it('GET /metrics expose les métriques Prometheus', async () => {
    const app = makeApp().app;
    await request(app).get('/health');
    const res = await request(app).get('/metrics');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/plain');
    expect(res.text).toContain('http_request_duration_seconds');
    expect(res.text).toContain('process_cpu_seconds_total');
    expect(res.text).toContain('service="inventory"');
  });
});
