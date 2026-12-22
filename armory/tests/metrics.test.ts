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

describe('Métriques Prometheus', () => {
  it('GET /metrics expose les métriques Prometheus', async () => {
    const app = makeApp();
    await request(app).get('/health');
    const res = await request(app).get('/metrics');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/plain');
    expect(res.text).toContain('http_request_duration_seconds');
    expect(res.text).toContain('process_cpu_seconds_total');
    expect(res.text).toContain('service="armory"');
  });
});
