import type { Prisma, PrismaClient } from '@prisma/client';
import type { Loss } from '../domain/combat.js';
import type { GameStore } from '../domain/game.store.js';
import type { Mission, MissionRepository } from '../domain/mission.js';
import type { PlayerRepository, PlayerState } from '../domain/player.js';
import type { Page, Territory, TerritoryRepository, TerritorySort } from '../domain/territory.js';

const orderBy = (sort: TerritorySort): Prisma.TerritoryOrderByWithRelationInput[] => {
  if (sort === 'position') return [{ y: 'asc' }, { x: 'asc' }];
  return [{ [sort]: 'asc' }, { id: 'asc' }];
};

type MissionRow = Omit<Mission, 'losses'> & { losses: Prisma.JsonValue };
const toMission = (row: MissionRow): Mission => ({ ...row, losses: row.losses as unknown as Loss[] });

/**
 * Implémentation Prisma des dépôts et du store transactionnel.
 */
export class PrismaGameData
  implements TerritoryRepository, MissionRepository, PlayerRepository, GameStore
{
  constructor(private readonly prisma: PrismaClient) {}

  async list(page: number, pageSize: number, sort: TerritorySort): Promise<Page<Territory>> {
    const [items, total] = await Promise.all([
      this.prisma.territory.findMany({
        orderBy: orderBy(sort),
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.territory.count(),
    ]);
    return { items, page, pageSize, total };
  }

  listByOwner(ownerId: string): Promise<Territory[]> {
    return this.prisma.territory.findMany({ where: { ownerId }, orderBy: [{ y: 'asc' }, { x: 'asc' }] });
  }

  findById(id: string): Promise<Territory | null> {
    return this.prisma.territory.findUnique({ where: { id } });
  }

  async listByUser(userId: string, page: number, pageSize: number): Promise<Page<Mission>> {
    const [rows, total] = await Promise.all([
      this.prisma.mission.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.mission.count({ where: { userId } }),
    ]);
    return { items: rows.map(toMission), page, pageSize, total };
  }

  async findMissionById(id: string): Promise<Mission | null> {
    const row = await this.prisma.mission.findUnique({ where: { id } });
    return row ? toMission(row) : null;
  }

  getOrCreate(userId: string, attacksPerTurn: number): Promise<PlayerState> {
    return this.prisma.playerState.upsert({
      where: { userId },
      create: { userId, attacksLeft: attacksPerTurn },
      update: {},
    });
  }

  async recordMission(mission: Mission, newOwnerId: string | null): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.mission.create({
        data: { ...mission, losses: mission.losses as unknown as Prisma.InputJsonValue },
      });
      if (newOwnerId) {
        await tx.territory.update({ where: { id: mission.territoryId }, data: { ownerId: newOwnerId } });
      }
      await tx.playerState.update({
        where: { userId: mission.userId },
        data: { attacksLeft: { decrement: 1 } },
      });
    });
  }

  endTurn(userId: string, attacksPerTurn: number, now: Date): Promise<PlayerState> {
    return this.prisma.playerState.update({
      where: { userId },
      data: { turn: { increment: 1 }, attacksLeft: attacksPerTurn, lastTurnEndedAt: now },
    });
  }
}
