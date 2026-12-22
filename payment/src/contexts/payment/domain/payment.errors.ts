import { DomainError } from '../../../shared/domain-error.js';

export class PaymentNotFoundError extends DomainError {
  constructor(id: string) {
    super(`Payment ${id} not found`, 404, 'https://polyshop.fr/problems/payment-not-found', 'Not Found');
  }
}

export class PaymentForbiddenError extends DomainError {
  constructor() {
    super('You cannot access this payment', 403, 'https://polyshop.fr/problems/forbidden', 'Forbidden');
  }
}
