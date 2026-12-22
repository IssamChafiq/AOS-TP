import { TerritoryNotFound } from '../domain/mission.errors.js';
import type { Territory, TerritoryRepository, TerritorySort } from '../domain/territory.js';

export interface ListTerritoriesQuery {
  page: number;
  pageSize: number;
  sort: TerritorySort;
}

export class ListTerritories {
  constructor(private readonly territories: TerritoryRepository) {}

  execute(query: ListTerritoriesQuery) {
    return this.territories.list(query.page, query.pageSize, query.sort);
  }
}

export class GetTerritory {
  constructor(private readonly territories: TerritoryRepository) {}

  async execute(id: string): Promise<Territory> {
    const territory = await this.territories.findById(id);
    if (!territory) throw new TerritoryNotFound(id);
    return territory;
  }
}
