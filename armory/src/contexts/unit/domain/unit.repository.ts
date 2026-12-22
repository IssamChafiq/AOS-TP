import type { Page, Unit, UnitQuery } from './unit.js';

/**
 * Port secondaire : accès en lecture aux unités
 */
export interface UnitRepository {
  findById(id: string): Promise<Unit | null>;
  findPage(query: UnitQuery): Promise<Page<Unit>>;
}
