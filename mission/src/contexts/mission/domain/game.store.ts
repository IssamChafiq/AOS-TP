import type { Mission } from './mission.js';
import type { PlayerState } from './player.js';

/**
 * Écritures qui touchent plusieurs tables : chaque méthode est une seule transaction.
 */
export interface GameStore {
  // Sauve la mission, change le propriétaire si victoire, retire une attaque
  recordMission(mission: Mission, newOwnerId: string | null): Promise<void>;
  // Tour suivant : turn + 1, attaques remises à zéro, date de fin enregistrée
  endTurn(userId: string, attacksPerTurn: number, now: Date): Promise<PlayerState>;
}
