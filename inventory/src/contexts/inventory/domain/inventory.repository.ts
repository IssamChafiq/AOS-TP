import type { OwnedUnit, Wallet } from './inventory.js';

export interface InventoryRepository {
  getOrCreateWallet(userId: string, startingGold: number): Promise<Wallet>;
  // Seulement les unités avec qty > 0
  listUnits(userId: string): Promise<OwnedUnit[]>;
}
