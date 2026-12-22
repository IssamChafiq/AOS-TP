import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { buildApp } from '../src/app.js';
import { InMemoryUnitRepository } from '../src/contexts/unit/infrastructure/in-memory-unit.repository.js';
import { GetUnit } from '../src/contexts/unit/use-cases/get-unit.js';
import { ListUnits } from '../src/contexts/unit/use-cases/list-units.js';
import { sampleUnits } from './helpers.js';

describe('Armory - API HTTP', () => {
  let app: ReturnType<typeof buildApp>;

  beforeEach(() => {
    const repo = new InMemoryUnitRepository(sampleUnits);
    app = buildApp({
      useCases: { getUnit: new GetUnit(repo), listUnits: new ListUnits(repo) },
    });
  });

  describe('GET /api/v1/units', () => {
    it('renvoie la liste avec les valeurs par défaut', async () => {
      const res = await request(app).get('/api/v1/units');
      expect(res.status).toBe(200);
      expect(res.body.total).toBe(4);
      expect(res.body.page).toBe(1);
      expect(res.body.pageSize).toBe(20);
      expect(res.body.items).toHaveLength(4);
    });

    it('pagine les résultats', async () => {
      const res = await request(app).get('/api/v1/units?page=2&pageSize=3');
      expect(res.status).toBe(200);
      expect(res.body.items).toHaveLength(1);
      expect(res.body.total).toBe(4);
      expect(res.body.page).toBe(2);
    });

    it('cherche par nom sans tenir compte de la casse', async () => {
      const res = await request(app).get('/api/v1/units?q=CHAR');
      expect(res.body.total).toBe(1);
      expect(res.body.items[0].name).toBe('Char léger');
    });

    it('filtre par catégorie', async () => {
      const res = await request(app).get('/api/v1/units?category=infanterie');
      expect(res.body.total).toBe(2);
    });

    it('trie par prix', async () => {
      const res = await request(app).get('/api/v1/units?sort=price');
      expect(res.body.items[0].name).toBe('Fantassin');
      expect(res.body.items[3].name).toBe('Hélicoptère');
    });

    it('renvoie 400 problem+json si la catégorie est invalide', async () => {
      const res = await request(app).get('/api/v1/units?category=marine');
      expect(res.status).toBe(400);
      expect(res.headers['content-type']).toContain('application/problem+json');
      expect(Array.isArray(res.body.errors)).toBe(true);
    });

    it('renvoie 400 si pageSize dépasse 100', async () => {
      const res = await request(app).get('/api/v1/units?pageSize=101');
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/v1/units/:id', () => {
    it('renvoie l\'unité avec la forme attendue', async () => {
      const res = await request(app).get('/api/v1/units/u1');
      expect(res.status).toBe(200);
      expect(res.body).toEqual(sampleUnits[0]);
    });

    it('renvoie 404 problem+json si inconnue', async () => {
      const res = await request(app).get('/api/v1/units/inconnu');
      expect(res.status).toBe(404);
      expect(res.headers['content-type']).toContain('application/problem+json');
      expect(res.body.status).toBe(404);
      expect(res.body.instance).toBe('/api/v1/units/inconnu');
    });

    it('renvoie 304 avec If-None-Match', async () => {
      const first = await request(app).get('/api/v1/units/u1');
      const etag = first.headers['etag'];
      expect(etag).toBeDefined();
      const second = await request(app).get('/api/v1/units/u1').set('If-None-Match', etag);
      expect(second.status).toBe(304);
    });
  });

  describe('Routes d\'écriture supprimées', () => {
    it('POST /api/v1/units renvoie 404', async () => {
      const res = await request(app).post('/api/v1/units').send({ name: 'Test' });
      expect(res.status).toBe(404);
    });

    it('DELETE /api/v1/units/u1 renvoie 404', async () => {
      const res = await request(app).delete('/api/v1/units/u1');
      expect(res.status).toBe(404);
    });
  });
});
