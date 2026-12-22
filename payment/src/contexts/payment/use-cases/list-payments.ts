import type { Payment } from '../domain/payment.js';
import type { PaymentRepository } from '../domain/payment.repository.js';

export interface ListPaymentsInput {
  referenceId?: string;
  page: number;
  pageSize: number;
}

export class ListPayments {
  constructor(private readonly repo: PaymentRepository) {}

  // Un utilisateur voit ses paiements, un admin voit tout
  async execute(
    input: ListPaymentsInput,
    user: { id: string; role: string }
  ): Promise<{ items: Payment[]; page: number; pageSize: number; total: number }> {
    const { items, total } = await this.repo.list({
      userId: user.role === 'admin' ? undefined : user.id,
      referenceId: input.referenceId,
      page: input.page,
      pageSize: input.pageSize,
    });
    return { items, page: input.page, pageSize: input.pageSize, total };
  }
}
