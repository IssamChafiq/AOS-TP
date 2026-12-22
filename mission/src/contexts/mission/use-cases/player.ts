import { logger } from '../../../infrastructure/logger.js';
import type { EventPublisher } from '../../../shared/event-publisher.js';
import type { GameStore } from '../domain/game.store.js';
import { TurnTooSoon } from '../domain/mission.errors.js';
import type { PlayerRepository } from '../domain/player.js';
import type { Territory, TerritoryRepository } from '../domain/territory.js';

export interface TurnRules {
  attacksPerTurn: number;
  baseIncome: number;
  turnMinSeconds: number;
}

const incomeOf = (owned: Territory[], baseIncome: number) =>
  baseIncome + owned.reduce((sum, t) => sum + t.income, 0);

export class GetPlayer {
  constructor(
    private readonly players: PlayerRepository,
    private readonly territories: TerritoryRepository,
    private readonly rules: TurnRules
  ) {}

  async execute(userId: string, now: Date) {
    const player = await this.players.getOrCreate(userId, this.rules.attacksPerTurn);
    const owned = await this.territories.listByOwner(userId);
    let nextTurnAt: string | null = null;
    if (player.lastTurnEndedAt) {
      const next = player.lastTurnEndedAt.getTime() + this.rules.turnMinSeconds * 1000;
      if (next > now.getTime()) nextTurnAt = new Date(next).toISOString();
    }
    return {
      userId,
      turn: player.turn,
      attacksLeft: player.attacksLeft,
      territories: owned,
      incomePerTurn: incomeOf(owned, this.rules.baseIncome),
      nextTurnAt,
    };
  }
}

export class EndTurn {
  constructor(
    private readonly players: PlayerRepository,
    private readonly territories: TerritoryRepository,
    private readonly store: GameStore,
    private readonly events: EventPublisher,
    private readonly rules: TurnRules
  ) {}

  async execute(userId: string, now: Date, requestId?: string) {
    const player = await this.players.getOrCreate(userId, this.rules.attacksPerTurn);
    if (player.lastTurnEndedAt) {
      const elapsed = (now.getTime() - player.lastTurnEndedAt.getTime()) / 1000;
      if (elapsed < this.rules.turnMinSeconds) {
        throw new TurnTooSoon(Math.ceil(this.rules.turnMinSeconds - elapsed));
      }
    }
    const owned = await this.territories.listByOwner(userId);
    const income = incomeOf(owned, this.rules.baseIncome);
    const updated = await this.store.endTurn(userId, this.rules.attacksPerTurn, now);

    try {
      await this.events.publish('turn.ended', { userId, turn: player.turn, income }, requestId);
    } catch (err) {
      logger.error({ err, userId }, 'Publication de turn.ended impossible');
    }
    return { turn: updated.turn, income, attacksLeft: updated.attacksLeft };
  }
}
