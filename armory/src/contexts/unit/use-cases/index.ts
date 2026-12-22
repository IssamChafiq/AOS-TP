import type { GetUnit } from './get-unit.js';
import type { ListUnits } from './list-units.js';

export interface UnitUseCases {
  getUnit: GetUnit;
  listUnits: ListUnits;
}
