import type { Payment } from '../domain/payment.js';
import type { PaymentRepository } from '../domain/payment.repository.js';
import type { EventPublisher } from '../../../shared/event-publisher.js';
import { logger } from '../../../infrastructure/logger.js';

export interface CreatePaymentInput {
  referenceId: string;
  amountCents: number;
  currency: string;
  simulate?: 'succeed' | 'fail';
  userId: string;
  requestId?: string;
}

/**
 * Crée un paiement simulé. Idempotent sur (referenceId, userId) :
 * si le paiement existe déjà, on le renvoie sans publier d'événement.
 */
export class CreatePayment {
  constructor(
    private readonly repo: PaymentRepository,
    private readonly events: EventPublisher
  ) {}

  async execute(input: CreatePaymentInput): Promise<{ payment: Payment; created: boolean }> {
    const existing = await this.repo.findByReference(input.referenceId, input.userId);
    if (existing) return { payment: existing, created: false };

    const failed = input.simulate === 'fail';
    const payment = await this.repo.save({
      referenceId: input.referenceId,
      userId: input.userId,
      amountCents: input.amountCents,
      currency: input.currency,
      status: failed ? 'FAILED' : 'SUCCEEDED',
    });

    // Si Redis tombe, le paiement reste enregistré : on log seulement
    try {
      await this.events.publish(
        failed ? 'payment.failed' : 'payment.succeeded',
        {
          paymentId: payment.id,
          referenceId: payment.referenceId,
          userId: payment.userId,
          amountCents: payment.amountCents,
          ...(failed ? { reason: 'SIMULATED_FAILURE' } : {}),
        },
        input.requestId
      );
    } catch (err) {
      logger.error({ err, paymentId: payment.id }, 'Publication de l événement impossible');
    }

    return { payment, created: true };
  }
}
