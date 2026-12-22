import type { Order, OrderSummary } from '../domain/order.js';
import { OrderForbiddenError, OrderNotFoundError } from '../domain/order.errors.js';
import type { OrderRepository, OrderSort } from '../domain/order.repository.js';

export class ListOrders {
  constructor(private readonly orders: OrderRepository) {}

  async execute(userId: string, page: number, pageSize: number, sort: OrderSort) {
    const { items, total } = await this.orders.listByUser(userId, page, pageSize, sort);
    return { items, page, pageSize, total };
  }
}

export class GetOrder {
  constructor(private readonly orders: OrderRepository) {}

  // Le propriétaire ou un admin peut lire la commande
  async execute(id: string, user: { id: string; role: string }): Promise<Order> {
    const order = await this.orders.findById(id);
    if (!order) throw new OrderNotFoundError(id);
    if (order.userId !== user.id && user.role !== 'admin') throw new OrderForbiddenError();
    return order;
  }
}

export class GetOrderSummary {
  constructor(private readonly orders: OrderRepository) {}

  execute(userId: string): Promise<OrderSummary> {
    return this.orders.summaryForUser(userId);
  }
}
