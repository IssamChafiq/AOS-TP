import type { PrismaClient } from '@prisma/client';
import type { OwnedUnit, Wallet } from '../domain/inventory.js';
import type { InventoryRepository } from '../domain/inventory.repository.js';

export class PrismaInventoryRepository implements InventoryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getOrCreateWallet(userId: string, startingGold: number): Promise<Wallet> {
    // upsert sans mise à jour : crée le portefeuille seulement s'il n'existe pas
    const row = await this.prisma.wallet.upsert({
      where: { userId },
      create: { userId, gold: startingGold },
      update: {},
    });
    return { userId: row.userId, gold: row.gold };
  }

  async listUnits(userId: string): Promise<OwnedUnit[]> {
    const rows = await this.prisma.ownedUnit.findMany({
      where: { userId, qty: { gt: 0 } },
      orderBy: { unitId: 'asc' },
    });
    return rows.map(({ unitId, name, category, attack, qty }) => ({
      unitId,
      name,
      category,
      attack,
      qty,
    }));
  }
}
