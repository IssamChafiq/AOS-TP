import { DomainError } from '../../../shared/domain-error.js';

const base = 'https://polyshop.fr/problems';

export class TerritoryNotFound extends DomainError {
  constructor(id: string) {
    super(`Territoire ${id} introuvable`, 404, `${base}/territory-not-found`, 'Territory not found');
  }
}

export class MissionNotFound extends DomainError {
  constructor(id: string) {
    super(`Mission ${id} introuvable`, 404, `${base}/mission-not-found`, 'Mission not found');
  }
}

export class MissionForbidden extends DomainError {
  constructor() {
    super("Cette mission appartient à un autre joueur", 403, `${base}/forbidden`, 'Forbidden');
  }
}

export class AlreadyOwner extends DomainError {
  constructor() {
    super('Tu possèdes déjà ce territoire', 409, `${base}/already-owner`, 'Already owner');
  }
}

export class NoAttacksLeft extends DomainError {
  constructor() {
    super("Plus d'attaque disponible : termine ton tour", 409, `${base}/no-attacks-left`, 'No attacks left');
  }
}

export class NoUnits extends DomainError {
  constructor() {
    super("Aucune unité capable d'attaquer : achète des unités", 409, `${base}/no-units`, 'No units');
  }
}

export class TurnTooSoon extends DomainError {
  constructor(seconds: number) {
    super(
      `Fin de tour trop rapide : attends encore ${seconds} seconde(s)`,
      409,
      `${base}/turn-too-soon`,
      'Turn too soon'
    );
  }
}

export class InventoryUnavailable extends DomainError {
  constructor() {
    super('Le service inventory est indisponible', 503, `${base}/inventory-unavailable`, 'Service Unavailable');
  }
}
