import type { Payment } from '../domain/payment.js';
import { PaymentForbiddenError, PaymentNotFoundError } from '../domain/payment.errors.js';
import type { PaymentRepository } from '../domain/payment.repository.js';

export class GetPayment {
  constructor(private readonly repo: PaymentRepository) {}

  async execute(id: string, user: { id: string; role: string }): Promise<Payment> {
    const payment = await this.repo.findById(id);
    if (!payment) throw new PaymentNotFoundError(id);
    if (user.role !== 'admin' && payment.userId !== user.id) throw new PaymentForbiddenError();
    return payment;
  }
}
