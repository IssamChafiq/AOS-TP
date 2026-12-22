export interface Territory {
  id: string;
  name: string;
  x: number;
  y: number;
  defense: number;
  income: number;
  loot: number;
  ownerId: string | null;
}

export type TerritorySort = 'position' | 'name' | 'defense' | 'income';

export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export interface TerritoryRepository {
  list(page: number, pageSize: number, sort: TerritorySort): Promise<Page<Territory>>;
  // Toutes les cases d'un joueur
  listByOwner(ownerId: string): Promise<Territory[]>;
  findById(id: string): Promise<Territory | null>;
}
