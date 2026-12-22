import { attackPower } from '../domain/inventory.js';
import type { InventoryRepository } from '../domain/inventory.repository.js';

export class GetInventory {
  constructor(
    private readonly repo: InventoryRepository,
    private readonly startingGold: number
  ) {}

  async execute(userId: string) {
    const wallet = await this.repo.getOrCreateWallet(userId, this.startingGold);
    const units = await this.repo.listUnits(userId);
    return { userId, gold: wallet.gold, units, attackPower: attackPower(units) };
  }
}
