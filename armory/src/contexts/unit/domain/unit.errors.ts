import { DomainError } from '../../../shared/domain-error.js';

/**
 * Erreur levée quand une unité n'existe pas.
 * Code HTTP : 404 Not Found
 */
export class UnitNotFound extends DomainError {
  constructor(id: string) {
    super(
      `No unit with id '${id}'`,
      404,
      'https://polyshop.fr/problems/unit-not-found',
      'Unit not found'
    );
  }
}
