import { randomUUID } from 'node:crypto';
import type { Payment } from '../domain/payment.js';
import type { ListFilter, PaymentRepository } from '../domain/payment.repository.js';

export class InMemoryPaymentRepository implements PaymentRepository {
  private payments: Payment[] = [];

  async save(data: Omit<Payment, 'id' | 'createdAt'>): Promise<Payment> {
    const payment: Payment = { ...data, id: randomUUID(), createdAt: new Date() };
    this.payments.push(payment);
    return payment;
  }

  async findById(id: string): Promise<Payment | null> {
    return this.payments.find((p) => p.id === id) ?? null;
  }

  async findByReference(referenceId: string, userId: string): Promise<Payment | null> {
    return this.payments.find((p) => p.referenceId === referenceId && p.userId === userId) ?? null;
  }

  async list(filter: ListFilter): Promise<{ items: Payment[]; total: number }> {
    const all = this.payments
      .filter((p) => !filter.userId || p.userId === filter.userId)
      .filter((p) => !filter.referenceId || p.referenceId === filter.referenceId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    const start = (filter.page - 1) * filter.pageSize;
    return { items: all.slice(start, start + filter.pageSize), total: all.length };
  }
}
