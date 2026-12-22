import type { OwnedUnit, Wallet } from '../domain/inventory.js';
import type { InventoryRepository } from '../domain/inventory.repository.js';

export class InMemoryInventoryRepository implements InventoryRepository {
  private readonly wallets = new Map<string, Wallet>();
  private readonly units = new Map<string, OwnedUnit[]>();

  async getOrCreateWallet(userId: string, startingGold: number): Promise<Wallet> {
    let wallet = this.wallets.get(userId);
    if (!wallet) {
      wallet = { userId, gold: startingGold };
      this.wallets.set(userId, wallet);
    }
    return wallet;
  }

  async listUnits(userId: string): Promise<OwnedUnit[]> {
    return (this.units.get(userId) ?? []).filter((u) => u.qty > 0);
  }

  // Aide pour les tests
  seedUnits(userId: string, units: OwnedUnit[]): void {
    this.units.set(userId, units);
  }
}
