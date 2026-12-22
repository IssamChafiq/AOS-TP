export interface CatalogUnit {
  id: string;
  name: string;
  price: number;
}

// Port vers le service armory (appel synchrone)
export interface ArmoryCatalog {
  // Renvoie null si l'unité n'existe pas, lève ArmoryUnavailableError si armory est injoignable
  getUnit(unitId: string, requestId?: string): Promise<CatalogUnit | null>;
}
