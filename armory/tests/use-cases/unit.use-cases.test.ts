import { describe, it, expect, vi } from 'vitest';
import { InMemoryUnitRepository } from '../../src/contexts/unit/infrastructure/in-memory-unit.repository.js';
import { GetUnit } from '../../src/contexts/unit/use-cases/get-unit.js';
import { ListUnits } from '../../src/contexts/unit/use-cases/list-units.js';
import { UnitNotFound } from '../../src/contexts/unit/domain/unit.errors.js';
import type { UnitRepository } from '../../src/contexts/unit/domain/unit.repository.js';
import { sampleUnits } from '../helpers.js';

describe('Use cases des unités', () => {
  describe('GetUnit', () => {
    it('lève UnitNotFound si l\'unité est absente', async () => {
      const mockRepo = { findById: vi.fn(async () => null) } as unknown as UnitRepository;
      await expect(new GetUnit(mockRepo).execute('42')).rejects.toBeInstanceOf(UnitNotFound);
    });

    it('retourne l\'unité si elle existe', async () => {
      const repo = new InMemoryUnitRepository(sampleUnits);
      const unit = await new GetUnit(repo).execute('u3');
      expect(unit.name).toBe('Char léger');
    });
  });

  describe('ListUnits', () => {
    const repo = new InMemoryUnitRepository(sampleUnits);

    it('filtre par catégorie', async () => {
      const page = await new ListUnits(repo).execute({ category: 'aviation' });
      expect(page.total).toBe(1);
      expect(page.items[0].name).toBe('Hélicoptère');
    });

    it('trie par attaque', async () => {
      const page = await new ListUnits(repo).execute({ sort: 'attack' });
      expect(page.items.map((u) => u.attack)).toEqual([5, 15, 45, 70]);
    });

    it('pagine', async () => {
      const page = await new ListUnits(repo).execute({ page: 2, pageSize: 3 });
      expect(page.items).toHaveLength(1);
      expect(page.total).toBe(4);
    });
  });
});
