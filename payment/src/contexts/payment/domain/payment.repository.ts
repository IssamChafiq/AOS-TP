import type { Payment } from './payment.js';

export interface ListFilter {
  userId?: string;
  referenceId?: string;
  page: number;
  pageSize: number;
}

export interface PaymentRepository {
  save(payment: Omit<Payment, 'id' | 'createdAt'>): Promise<Payment>;
  findById(id: string): Promise<Payment | null>;
  findByReference(referenceId: string, userId: string): Promise<Payment | null>;
  list(filter: ListFilter): Promise<{ items: Payment[]; total: number }>;
}
