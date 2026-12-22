import { DomainError } from '../../../shared/domain-error.js';

export class OrderNotFoundError extends DomainError {
  constructor(id: string) {
    super(`Order ${id} not found`, 404, 'https://polyshop.fr/problems/order-not-found', 'Not Found');
  }
}

export class OrderForbiddenError extends DomainError {
  constructor() {
    super('You cannot access this order', 403, 'https://polyshop.fr/problems/forbidden', 'Forbidden');
  }
}

export class InvalidOrderTransition extends DomainError {
  constructor(from: string, to: string) {
    super(
      `Cannot move an order from ${from} to ${to}`,
      409,
      'https://polyshop.fr/problems/invalid-order-transition',
      'Conflict'
    );
  }
}
