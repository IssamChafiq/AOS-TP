import type { OwnedUnit } from './inventory.js';
import type { Order } from './order.js';

/**
 * Port des écritures qui touchent plusieurs tables.
 * Chaque méthode est une seule transaction en base.
 */
export interface ShopStore {
  // Enregistre la commande PAID et retire l'or du portefeuille
  payAndDebit(order: Order, startingGold: number): Promise<void>;
  // Enregistre la commande DELIVERED et ajoute les unités achetées
  deliver(order: Order, units: OwnedUnit[]): Promise<void>;
  // Retire les unités perdues (jamais sous 0) et ajoute l'or du butin
  applyMission(
    userId: string,
    losses: { unitId: string; qty: number }[],
    loot: number,
    startingGold: number
  ): Promise<void>;
  // Ajoute de l'or (revenu de tour)
  addGold(userId: string, amount: number, startingGold: number): Promise<void>;
  isProcessed(eventId: string): Promise<boolean>;
  markProcessed(eventId: string): Promise<void>;
}
