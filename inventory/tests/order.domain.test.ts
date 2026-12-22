import { describe, it, expect } from 'vitest';
import { attackPower } from '../src/contexts/inventory/domain/inventory.js';
import { cancel, markDelivered, markPaid, summarize } from '../src/contexts/inventory/domain/order.js';
import { InvalidOrderTransition } from '../src/contexts/inventory/domain/order.errors.js';
import { makeOrder } from './helpers.js';

describe('Machine à états des commandes', () => {
  it('PENDING -> PAID garde le paymentId', () => {
    const o = markPaid(makeOrder(), 'pay-1');
    expect(o.status).toBe('PAID');
    expect(o.paymentId).toBe('pay-1');
  });

  it('PENDING -> CANCELLED garde la raison', () => {
    const o = cancel(makeOrder(), 'INSUFFICIENT_GOLD');
    expect(o.status).toBe('CANCELLED');
    expect(o.reason).toBe('INSUFFICIENT_GOLD');
  });

  it('PAID -> DELIVERED', () => {
    const o = markDelivered(makeOrder({ status: 'PAID' }));
    expect(o.status).toBe('DELIVERED');
  });

  it('refuse les transitions interdites', () => {
    expect(() => markDelivered(makeOrder({ status: 'PENDING' }))).toThrow(InvalidOrderTransition);
    expect(() => cancel(makeOrder({ status: 'PAID' }), 'PAYMENT_FAILED')).toThrow(InvalidOrderTransition);
    expect(() => markPaid(makeOrder({ status: 'CANCELLED' }), 'p')).toThrow(InvalidOrderTransition);
    expect(() => markPaid(makeOrder({ status: 'PAID' }), 'p')).toThrow(InvalidOrderTransition);
    expect(() => cancel(makeOrder({ status: 'DELIVERED' }), 'UNKNOWN_UNIT')).toThrow(InvalidOrderTransition);
  });

  it('summarize compte les statuts et le total dépensé', () => {
    const s = summarize([
      makeOrder({ status: 'PAID', total: 100 }),
      makeOrder({ status: 'DELIVERED', total: 50 }),
      makeOrder({ status: 'CANCELLED', total: 999 }),
    ]);
    expect(s.totalOrders).toBe(3);
    expect(s.byStatus).toEqual({ PENDING: 0, PAID: 1, DELIVERED: 1, CANCELLED: 1 });
    expect(s.totalSpent).toBe(150);
  });
});

describe('attackPower', () => {
  it('somme qty * attack', () => {
    expect(attackPower([{ qty: 2, attack: 10 }, { qty: 3, attack: 5 }])).toBe(35);
  });

  it('vaut 0 sans unité', () => {
    expect(attackPower([])).toBe(0);
  });
});
