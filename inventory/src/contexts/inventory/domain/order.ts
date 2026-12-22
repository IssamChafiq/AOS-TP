import { InvalidOrderTransition } from './order.errors.js';

export type OrderStatus = 'PENDING' | 'PAID' | 'DELIVERED' | 'CANCELLED';
export type CancelReason =
  | 'PRICE_MISMATCH'
  | 'UNKNOWN_UNIT'
  | 'INSUFFICIENT_GOLD'
  | 'PAYMENT_FAILED';

export const ORDER_STATUSES: OrderStatus[] = ['PENDING', 'PAID', 'DELIVERED', 'CANCELLED'];

export interface OrderItem {
  unitId: string;
  name: string;
  attack: number;
  qty: number;
  price: number;
}

export interface Order {
  id: string;
  userId: string;
  cartId: string;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  reason?: CancelReason;
  paymentId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderSummary {
  totalOrders: number;
  byStatus: Record<OrderStatus, number>;
  totalSpent: number;
}

// Transitions autorisées : PENDING -> PAID | CANCELLED, PAID -> DELIVERED
const allowed: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['PAID', 'CANCELLED'],
  PAID: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

function assertTransition(order: Order, to: OrderStatus): void {
  if (!allowed[order.status].includes(to)) {
    throw new InvalidOrderTransition(order.status, to);
  }
}

export function markPaid(order: Order, paymentId: string): Order {
  assertTransition(order, 'PAID');
  return { ...order, status: 'PAID', paymentId, updatedAt: new Date() };
}

export function markDelivered(order: Order): Order {
  assertTransition(order, 'DELIVERED');
  return { ...order, status: 'DELIVERED', updatedAt: new Date() };
}

export function cancel(order: Order, reason: CancelReason): Order {
  assertTransition(order, 'CANCELLED');
  return { ...order, status: 'CANCELLED', reason, updatedAt: new Date() };
}

// Calcule le résumé à partir d'une liste de commandes
export function summarize(orders: Pick<Order, 'status' | 'total'>[]): OrderSummary {
  const byStatus: Record<OrderStatus, number> = { PENDING: 0, PAID: 0, DELIVERED: 0, CANCELLED: 0 };
  let totalSpent = 0;
  for (const o of orders) {
    byStatus[o.status] += 1;
    if (o.status === 'PAID' || o.status === 'DELIVERED') totalSpent += o.total;
  }
  return { totalOrders: orders.length, byStatus, totalSpent };
}
