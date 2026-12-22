import type { Order, OrderSummary } from './order.js';

export type OrderSort = 'createdAt' | 'total';

export interface OrderRepository {
  findById(id: string): Promise<Order | null>;
  findByCartId(cartId: string): Promise<Order | null>;
  // createdAt : plus récentes d'abord, total : plus chères d'abord
  listByUser(
    userId: string,
    page: number,
    pageSize: number,
    sort: OrderSort
  ): Promise<{ items: Order[]; total: number }>;
  summaryForUser(userId: string): Promise<OrderSummary>;
  // Crée ou met à jour la commande
  save(order: Order): Promise<Order>;
}
