import { randomUUID } from 'node:crypto';
import { logger } from '../../../infrastructure/logger.js';
import type { EventPublisher } from '../../../shared/event-publisher.js';
import { templateReport } from '../domain/battle-narrator.js';
import type { BattleNarrator } from '../domain/battle-narrator.js';
import { resolveCombat, rollFrom } from '../domain/combat.js';
import type { GameStore } from '../domain/game.store.js';
import type { InventoryGateway } from '../domain/inventory-gateway.js';
import type { Mission } from '../domain/mission.js';
import { AlreadyOwner, NoAttacksLeft, NoUnits, TerritoryNotFound } from '../domain/mission.errors.js';
import type { PlayerRepository } from '../domain/player.js';
import type { TerritoryRepository } from '../domain/territory.js';

export interface CreateMissionInput {
  userId: string;
  authorization: string;
  requestId?: string;
  territoryId: string;
}

export class CreateMission {
  constructor(
    private readonly territories: TerritoryRepository,
    private readonly players: PlayerRepository,
    private readonly store: GameStore,
    private readonly inventory: InventoryGateway,
    private readonly events: EventPublisher,
    private readonly random: () => number,
    private readonly attacksPerTurn: number,
    private readonly narrator: BattleNarrator
  ) {}

  async execute(input: CreateMissionInput): Promise<Mission> {
    const territory = await this.territories.findById(input.territoryId);
    if (!territory) throw new TerritoryNotFound(input.territoryId);
    if (territory.ownerId === input.userId) throw new AlreadyOwner();

    const player = await this.players.getOrCreate(input.userId, this.attacksPerTurn);
    if (player.attacksLeft <= 0) throw new NoAttacksLeft();

    const inventory = await this.inventory.getMyInventory(input.authorization, input.requestId);
    const units = inventory.units.filter((u) => u.qty > 0);
    const roll = rollFrom(this.random);
    const result = resolveCombat(units, territory.defense, territory.loot, roll);
    if (units.length === 0 || result.attackPower <= 0) throw new NoUnits();

    const lost = result.losses.reduce((sum, l) => sum + l.qty, 0);
    const summary = {
      territoryName: territory.name,
      success: result.success,
      attackPower: result.attackPower,
      defense: territory.defense,
      roll,
      lost,
      loot: result.loot,
      units: units.map((u) => ({ name: u.name, qty: u.qty })),
    };
    // Le conseiller ne décide de rien : s'il échoue, on garde le texte de base
    let report: string;
    try {
      report = (await this.narrator.narrate(summary, input.requestId)).trim();
    } catch (err) {
      logger.warn({ err, requestId: input.requestId }, 'Conseiller tactique indisponible, rapport par défaut');
      report = '';
    }
    if (!report) report = templateReport(summary);

    const mission: Mission = {
      id: randomUUID(),
      userId: input.userId,
      territoryId: territory.id,
      attackPower: result.attackPower,
      defense: territory.defense,
      roll,
      success: result.success,
      losses: result.losses,
      loot: result.loot,
      report,
      createdAt: new Date(),
    };
    await this.store.recordMission(mission, result.success ? input.userId : null);

    // La mission est déjà enregistrée : un échec de publication est seulement loggé
    try {
      await this.events.publish(
        'mission.resolved',
        {
          missionId: mission.id,
          userId: mission.userId,
          territoryId: mission.territoryId,
          success: mission.success,
          losses: mission.losses,
          loot: mission.loot,
        },
        input.requestId
      );
    } catch (err) {
      logger.error({ err, missionId: mission.id }, "Publication de mission.resolved impossible");
    }
    return mission;
  }
}
