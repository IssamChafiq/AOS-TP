import type { Prisma, PrismaClient } from '@prisma/client';
import type { OwnedUnit } from '../domain/inventory.js';
import type { Order } from '../domain/order.js';
import type { ShopStore } from '../domain/shop.store.js';

const orderData = (order: Order) => ({
  userId: order.userId,
  cartId: order.cartId,
  items: order.items as unknown as Prisma.InputJsonValue,
  total: order.total,
  status: order.status,
  reason: order.reason ?? null,
  paymentId: order.paymentId ?? null,
});

/**
 * Écritures multi-tables : chaque méthode utilise une transaction Prisma.
 */
export class PrismaShopStore implements ShopStore {
  constructor(private readonly prisma: PrismaClient) {}

  async payAndDebit(order: Order, startingGold: number): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.wallet.upsert({
        where: { userId: order.userId },
        create: { userId: order.userId, gold: startingGold },
        update: {},
      });
      await tx.wallet.update({
        where: { userId: order.userId },
        data: { gold: { decrement: order.total } },
      });
      await tx.order.update({ where: { id: order.id }, data: orderData(order) });
    });
  }

  async deliver(order: Order, units: OwnedUnit[]): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      for (const u of units) {
        await tx.ownedUnit.upsert({
          where: { userId_unitId: { userId: order.userId, unitId: u.unitId } },
          create: { userId: order.userId, ...u },
          update: { qty: { increment: u.qty } },
        });
      }
      await tx.order.update({ where: { id: order.id }, data: orderData(order) });
    });
  }

  async applyMission(
    userId: string,
    losses: { unitId: string; qty: number }[],
    loot: number,
    startingGold: number
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      for (const l of losses) {
        const row = await tx.ownedUnit.findUnique({
          where: { userId_unitId: { userId, unitId: l.unitId } },
        });
        if (!row) continue;
        await tx.ownedUnit.update({
          where: { userId_unitId: { userId, unitId: l.unitId } },
          data: { qty: Math.max(0, row.qty - l.qty) },
        });
      }
      await tx.wallet.upsert({
        where: { userId },
        create: { userId, gold: startingGold + loot },
        update: { gold: { increment: loot } },
      });
    });
  }

  async addGold(userId: string, amount: number, startingGold: number): Promise<void> {
    await this.prisma.wallet.upsert({
      where: { userId },
      create: { userId, gold: startingGold + amount },
      update: { gold: { increment: amount } },
    });
  }

  async isProcessed(eventId: string): Promise<boolean> {
    const row = await this.prisma.processedEvent.findUnique({ where: { eventId } });
    return row !== null;
  }

  async markProcessed(eventId: string): Promise<void> {
    await this.prisma.processedEvent.upsert({
      where: { eventId },
      create: { eventId },
      update: {},
    });
  }
}
