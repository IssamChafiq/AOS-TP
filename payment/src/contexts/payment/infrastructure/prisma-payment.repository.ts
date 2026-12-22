import type { PrismaClient } from '@prisma/client';
import type { Payment, PaymentStatus } from '../domain/payment.js';
import type { ListFilter, PaymentRepository } from '../domain/payment.repository.js';

type Row = Omit<Payment, 'status'> & { status: string };

const toPayment = (row: Row): Payment => ({ ...row, status: row.status as PaymentStatus });

export class PrismaPaymentRepository implements PaymentRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async save(data: Omit<Payment, 'id' | 'createdAt'>): Promise<Payment> {
    return toPayment(await this.prisma.payment.create({ data }));
  }

  async findById(id: string): Promise<Payment | null> {
    const row = await this.prisma.payment.findUnique({ where: { id } });
    return row ? toPayment(row) : null;
  }

  async findByReference(referenceId: string, userId: string): Promise<Payment | null> {
    const row = await this.prisma.payment.findUnique({
      where: { referenceId_userId: { referenceId, userId } },
    });
    return row ? toPayment(row) : null;
  }

  async list(filter: ListFilter): Promise<{ items: Payment[]; total: number }> {
    const where = {
      ...(filter.userId ? { userId: filter.userId } : {}),
      ...(filter.referenceId ? { referenceId: filter.referenceId } : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (filter.page - 1) * filter.pageSize,
        take: filter.pageSize,
      }),
      this.prisma.payment.count({ where }),
    ]);
    return { items: rows.map(toPayment), total };
  }
}
