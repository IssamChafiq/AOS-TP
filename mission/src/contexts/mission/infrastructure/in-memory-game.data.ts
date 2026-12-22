import type { GameStore } from '../domain/game.store.js';
import type { Mission, MissionRepository } from '../domain/mission.js';
import type { PlayerRepository, PlayerState } from '../domain/player.js';
import type { Page, Territory, TerritoryRepository, TerritorySort } from '../domain/territory.js';

const compare = (sort: TerritorySort) => (a: Territory, b: Territory) => {
  if (sort === 'position') return a.y - b.y || a.x - b.x;
  if (sort === 'name') return a.name.localeCompare(b.name);
  return a[sort] - b[sort];
};

/**
 * Implémentation en mémoire (tests) des dépôts et du store.
 */
export class InMemoryGameData
  implements TerritoryRepository, MissionRepository, PlayerRepository, GameStore
{
  territories = new Map<string, Territory>();
  missions: Mission[] = [];
  players = new Map<string, PlayerState>();

  constructor(territories: Territory[] = []) {
    for (const t of territories) this.territories.set(t.id, { ...t });
  }

  async list(page: number, pageSize: number, sort: TerritorySort): Promise<Page<Territory>> {
    const all = [...this.territories.values()].sort(compare(sort));
    const items = all.slice((page - 1) * pageSize, page * pageSize);
    return { items, page, pageSize, total: all.length };
  }

  async listByOwner(ownerId: string): Promise<Territory[]> {
    return [...this.territories.values()].filter((t) => t.ownerId === ownerId).sort(compare('position'));
  }

  async findById(id: string): Promise<Territory | null> {
    return this.territories.get(id) ?? null;
  }

  async listByUser(userId: string, page: number, pageSize: number): Promise<Page<Mission>> {
    const mine = this.missions
      .filter((m) => m.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return { items: mine.slice((page - 1) * pageSize, page * pageSize), page, pageSize, total: mine.length };
  }

  async findMissionById(id: string): Promise<Mission | null> {
    return this.missions.find((m) => m.id === id) ?? null;
  }

  async getOrCreate(userId: string, attacksPerTurn: number): Promise<PlayerState> {
    let p = this.players.get(userId);
    if (!p) {
      const now = new Date();
      p = { userId, turn: 1, attacksLeft: attacksPerTurn, lastTurnEndedAt: null, createdAt: now, updatedAt: now };
      this.players.set(userId, p);
    }
    return { ...p };
  }

  async recordMission(mission: Mission, newOwnerId: string | null): Promise<void> {
    this.missions.push(mission);
    const territory = this.territories.get(mission.territoryId);
    if (newOwnerId && territory) territory.ownerId = newOwnerId;
    const p = this.players.get(mission.userId);
    if (p) p.attacksLeft -= 1;
  }

  async endTurn(userId: string, attacksPerTurn: number, now: Date): Promise<PlayerState> {
    const p = this.players.get(userId)!;
    p.turn += 1;
    p.attacksLeft = attacksPerTurn;
    p.lastTurnEndedAt = now;
    p.updatedAt = now;
    return { ...p };
  }
}
