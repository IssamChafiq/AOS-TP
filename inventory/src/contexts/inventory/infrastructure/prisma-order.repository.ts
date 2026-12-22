import type { PrismaClient } from '@prisma/client';
import type { Prisma } from '@prisma/client';
import type { CancelReason, Order, OrderItem, OrderStatus, OrderSummary } from '../domain/order.js';
import { summarize } from '../domain/order.js';
import type { OrderRepository, OrderSort } from '../domain/order.repository.js';

type Row = {
  id: string;
  userId: string;
  cartId: string;
  items: Prisma.JsonValue;
  total: number;
  status: string;
  reason: string | null;
  paymentId: string | null;
  createdAt: Date;
  updatedAt: Date;
};

const toOrder = (row: Row): Order => ({
  id: row.id,
  userId: row.userId,
  cartId: row.cartId,
  items: row.items as unknown as OrderItem[],
  total: row.total,
  status: row.status as OrderStatus,
  reason: (row.reason ?? undefined) as CancelReason | undefined,
  paymentId: row.paymentId ?? undefined,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

export class PrismaOrderRepository implements OrderRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<Order | null> {
    const row = await this.prisma.order.findUnique({ where: { id } });
    return row ? toOrder(row) : null;
  }

  async findByCartId(cartId: string): Promise<Order | null> {
    const row = await this.prisma.order.findUnique({ where: { cartId } });
    return row ? toOrder(row) : null;
  }

  async listByUser(userId: string, page: number, pageSize: number, sort: OrderSort) {
    const orderBy = sort === 'total' ? { total: 'desc' as const } : { createdAt: 'desc' as const };
    const [rows, total] = await Promise.all([
      this.prisma.order.findMany({
        where: { userId },
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.order.count({ where: { userId } }),
    ]);
    return { items: rows.map(toOrder), total };
  }

  async summaryForUser(userId: string): Promise<OrderSummary> {
    const rows = await this.prisma.order.findMany({
      where: { userId },
      select: { status: true, total: true },
    });
    return summarize(rows.map((r) => ({ status: r.status as OrderStatus, total: r.total })));
  }

  async save(order: Order): Promise<Order> {
    const data = {
      userId: order.userId,
      cartId: order.cartId,
      items: order.items as unknown as Prisma.InputJsonValue,
      total: order.total,
      status: order.status,
      reason: order.reason ?? null,
      paymentId: order.paymentId ?? null,
    };
    const row = await this.prisma.order.upsert({
      where: { id: order.id },
      create: { id: order.id, ...data },
      update: data,
    });
    return toOrder(row);
  }
}
