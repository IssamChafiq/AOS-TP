import type { Page, Unit, UnitQuery } from '../domain/unit.js';
import type { UnitRepository } from '../domain/unit.repository.js';

/**
 * Cas d'usage : liste paginée et filtrée des unités
 */
export class ListUnits {
  constructor(private readonly units: UnitRepository) {}

  async execute(query: UnitQuery = {}): Promise<Page<Unit>> {
    return this.units.findPage(query);
  }
}
