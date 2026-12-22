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

  addUnits(userId: string, added: OwnedUnit[]): void {
    const list = this.units.get(userId) ?? [];
    for (const u of added) {
      const found = list.find((x) => x.unitId === u.unitId);
      if (found) found.qty += u.qty;
      else list.push({ ...u });
    }
    this.units.set(userId, list);
  }

  // Jamais sous 0
  removeUnits(userId: string, lost: { unitId: string; qty: number }[]): void {
    const list = this.units.get(userId) ?? [];
    for (const l of lost) {
      const found = list.find((x) => x.unitId === l.unitId);
      if (found) found.qty = Math.max(0, found.qty - l.qty);
    }
  }

  // Aide pour les tests
  seedUnits(userId: string, units: OwnedUnit[]): void {
    this.units.set(userId, units);
  }
}
