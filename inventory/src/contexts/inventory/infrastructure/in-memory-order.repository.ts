import type { Order, OrderSummary } from '../domain/order.js';
import { summarize } from '../domain/order.js';
import type { OrderRepository, OrderSort } from '../domain/order.repository.js';

export class InMemoryOrderRepository implements OrderRepository {
  private readonly orders = new Map<string, Order>();

  async findById(id: string): Promise<Order | null> {
    return this.orders.get(id) ?? null;
  }

  async findByCartId(cartId: string): Promise<Order | null> {
    return [...this.orders.values()].find((o) => o.cartId === cartId) ?? null;
  }

  async listByUser(userId: string, page: number, pageSize: number, sort: OrderSort) {
    const mine = [...this.orders.values()].filter((o) => o.userId === userId);
    mine.sort((a, b) =>
      sort === 'total'
        ? b.total - a.total
        : b.createdAt.getTime() - a.createdAt.getTime()
    );
    return { items: mine.slice((page - 1) * pageSize, page * pageSize), total: mine.length };
  }

  async summaryForUser(userId: string): Promise<OrderSummary> {
    return summarize([...this.orders.values()].filter((o) => o.userId === userId));
  }

  async save(order: Order): Promise<Order> {
    this.orders.set(order.id, order);
    return order;
  }
}
