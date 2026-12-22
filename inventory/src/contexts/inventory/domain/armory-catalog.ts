export interface CatalogUnit {
  id: string;
  name: string;
  category: string;
  attack: number;
  price: number;
}

// Port : récupère une unité auprès du service armory (null si elle n'existe pas)
export interface ArmoryCatalog {
  getUnit(unitId: string, requestId?: string): Promise<CatalogUnit | null>;
}
