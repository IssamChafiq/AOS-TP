import type { ShopStore } from '../domain/shop.store.js';
import type { CartCheckedOut, CheckoutOrder } from './checkout-order.js';

export interface EventEnvelope {
  id: string;
  type: string;
  occurredAt?: string;
  requestId?: string;
  payload: unknown;
}

interface MissionResolved {
  userId: string;
  loot?: number;
  losses?: { unitId: string; qty: number }[];
}

interface TurnEnded {
  userId: string;
  income: number;
}

/**
 * Aiguille chaque événement vers le bon traitement.
 * Un événement déjà traité (même id d'enveloppe) est ignoré.
 * On le marque comme traité juste après le succès du traitement
 * (si le process s'arrête entre les deux, l'événement est rejoué).
 */
export class EventHandlers {
  constructor(
    private readonly checkoutOrder: CheckoutOrder,
    private readonly store: ShopStore,
    private readonly startingGold: number
  ) {}

  async handle(envelope: EventEnvelope): Promise<void> {
    if (await this.store.isProcessed(envelope.id)) return;

    switch (envelope.type) {
      case 'cart.checked_out':
        await this.checkoutOrder.execute(envelope.payload as CartCheckedOut, envelope.requestId);
        break;
      case 'mission.resolved': {
        const p = envelope.payload as MissionResolved;
        await this.store.applyMission(p.userId, p.losses ?? [], p.loot ?? 0, this.startingGold);
        break;
      }
      case 'turn.ended': {
        const p = envelope.payload as TurnEnded;
        await this.store.addGold(p.userId, p.income, this.startingGold);
        break;
      }
      default:
        // Type inconnu : ignoré (mais il sera quand même acquitté)
        return;
    }
    await this.store.markProcessed(envelope.id);
  }
}
