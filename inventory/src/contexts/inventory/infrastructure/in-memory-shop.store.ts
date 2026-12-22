import type { OwnedUnit } from '../domain/inventory.js';
import type { Order } from '../domain/order.js';
import type { ShopStore } from '../domain/shop.store.js';
import type { InMemoryInventoryRepository } from './in-memory-inventory.repository.js';
import type { InMemoryOrderRepository } from './in-memory-order.repository.js';

/**
 * Version en mémoire (tests) : partage les données des dépôts en mémoire.
 */
export class InMemoryShopStore implements ShopStore {
  private readonly processed = new Set<string>();

  constructor(
    private readonly orders: InMemoryOrderRepository,
    private readonly inventory: InMemoryInventoryRepository
  ) {}

  async payAndDebit(order: Order, startingGold: number): Promise<void> {
    const wallet = await this.inventory.getOrCreateWallet(order.userId, startingGold);
    wallet.gold -= order.total;
    await this.orders.save(order);
  }

  async deliver(order: Order, units: OwnedUnit[]): Promise<void> {
    this.inventory.addUnits(order.userId, units);
    await this.orders.save(order);
  }

  async applyMission(
    userId: string,
    losses: { unitId: string; qty: number }[],
    loot: number,
    startingGold: number
  ): Promise<void> {
    this.inventory.removeUnits(userId, losses);
    const wallet = await this.inventory.getOrCreateWallet(userId, startingGold);
    wallet.gold += loot;
  }

  async addGold(userId: string, amount: number, startingGold: number): Promise<void> {
    const wallet = await this.inventory.getOrCreateWallet(userId, startingGold);
    wallet.gold += amount;
  }

  async isProcessed(eventId: string): Promise<boolean> {
    return this.processed.has(eventId);
  }

  async markProcessed(eventId: string): Promise<void> {
    this.processed.add(eventId);
  }
}
