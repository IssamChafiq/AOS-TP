import jwt from 'jsonwebtoken';
import { buildApp } from '../src/app.js';
import type { InventoryGateway, PlayerInventory } from '../src/contexts/mission/domain/inventory-gateway.js';
import type { Territory } from '../src/contexts/mission/domain/territory.js';
import { InMemoryGameData } from '../src/contexts/mission/infrastructure/in-memory-game.data.js';
import type { BattleNarrator } from '../src/contexts/mission/domain/battle-narrator.js';
import { TemplateNarrator } from '../src/contexts/mission/infrastructure/template-narrator.js';
import { CreateMission } from '../src/contexts/mission/use-cases/create-mission.js';
import { GetMission, ListMissions } from '../src/contexts/mission/use-cases/missions.js';
import { EndTurn, GetPlayer } from '../src/contexts/mission/use-cases/player.js';
import { GetTerritory, ListTerritories } from '../src/contexts/mission/use-cases/territories.js';
import type { EventPublisher } from '../src/shared/event-publisher.js';

export const secret = 'super-secret-test-key-at-least-32-chars';
export const issuer = 'polyshop-auth-test';

export interface PublishedEvent {
  type: string;
  payload: object;
  requestId?: string;
}

export class FakeEventPublisher implements EventPublisher {
  events: PublishedEvent[] = [];

  async publish(type: string, payload: object, requestId?: string): Promise<void> {
    this.events.push({ type, payload, requestId });
  }
}

export class FakeInventoryGateway implements InventoryGateway {
  // 10 fantassins de 5 d'attaque : puissance 50
  inventory: PlayerInventory = {
    userId: 'u1',
    gold: 1000,
    units: [{ unitId: 'unit-1', name: 'Fantassin', category: 'infanterie', attack: 5, qty: 10 }],
    attackPower: 50,
  };
  error: Error | null = null;

  async getMyInventory(): Promise<PlayerInventory> {
    if (this.error) throw this.error;
    return this.inventory;
  }
}

export const territories: Territory[] = [
  { id: 't1', name: 'Colline', x: 0, y: 0, defense: 40, income: 20, loot: 20, ownerId: null },
  { id: 't2', name: 'Port', x: 1, y: 0, defense: 100, income: 40, loot: 50, ownerId: null },
  { id: 't3', name: 'Alpes', x: 0, y: 1, defense: 70, income: 30, loot: 35, ownerId: null },
];

export function tokenFor(userId: string, role: 'user' | 'admin' = 'user'): string {
  return jwt.sign({ role }, secret, { subject: userId, issuer, algorithm: 'HS256', expiresIn: 900 });
}

export interface TestOptions {
  checkReady?: () => Promise<void>;
  attacksPerTurn?: number;
  baseIncome?: number;
  turnMinSeconds?: number;
  random?: () => number;
  narrator?: BattleNarrator;
}

export function makeApp(options: TestOptions = {}) {
  const attacksPerTurn = options.attacksPerTurn ?? 2;
  const rules = {
    attacksPerTurn,
    baseIncome: options.baseIncome ?? 100,
    turnMinSeconds: options.turnMinSeconds ?? 30,
  };
  const data = new InMemoryGameData(territories);
  const publisher = new FakeEventPublisher();
  const gateway = new FakeInventoryGateway();
  const clock = { now: new Date('2026-01-01T10:00:00Z') };
  // random fixe 0.5 : jet de 1.0
  const random = options.random ?? (() => 0.5);

  const app = buildApp({
    useCases: {
      listTerritories: new ListTerritories(data),
      getTerritory: new GetTerritory(data),
      createMission: new CreateMission(data, data, data, gateway, publisher, random, attacksPerTurn, options.narrator ?? new TemplateNarrator()),
      listMissions: new ListMissions(data),
      getMission: new GetMission(data),
      getPlayer: new GetPlayer(data, data, rules),
      endTurn: new EndTurn(data, data, data, publisher, rules),
    },
    jwtSecret: secret,
    jwtIssuer: issuer,
    now: () => clock.now,
    checkReady: options.checkReady,
  });
  return { app, publisher, gateway, data, clock };
}
