import type { Unit } from '../domain/unit.js';
import { UnitNotFound } from '../domain/unit.errors.js';
import type { UnitRepository } from '../domain/unit.repository.js';

/**
 * Cas d'usage : récupérer une unité par son identifiant
 */
export class GetUnit {
  constructor(private readonly units: UnitRepository) {}

  async execute(id: string): Promise<Unit> {
    const unit = await this.units.findById(id);
    if (!unit) {
      throw new UnitNotFound(id);
    }
    return unit;
  }
}
