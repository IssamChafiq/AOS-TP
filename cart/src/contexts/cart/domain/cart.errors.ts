import { DomainError } from '../../../shared/domain-error.js';

export class UnitNotFoundError extends DomainError {
  constructor(unitId: string) {
    super(`Unit ${unitId} not found`, 404, 'https://polyshop.fr/problems/unit-not-found', 'Not Found');
  }
}

export class CartItemNotFoundError extends DomainError {
  constructor(unitId: string) {
    super(`Unit ${unitId} is not in the cart`, 404, 'https://polyshop.fr/problems/cart-item-not-found', 'Not Found');
  }
}

export class EmptyCartError extends DomainError {
  constructor() {
    super('The cart is empty', 409, 'https://polyshop.fr/problems/empty-cart', 'Conflict');
  }
}

export class ArmoryUnavailableError extends DomainError {
  constructor() {
    super('The armory service is unavailable', 503, 'https://polyshop.fr/problems/armory-unavailable', 'Service Unavailable');
  }
}
