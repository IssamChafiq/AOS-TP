import type { Loss } from './combat.js';
import type { Page } from './territory.js';

export interface Mission {
  id: string;
  userId: string;
  territoryId: string;
  attackPower: number;
  defense: number;
  roll: number;
  success: boolean;
  losses: Loss[];
  loot: number;
  report: string;
  createdAt: Date;
}

export interface MissionRepository {
  // Du plus récent au plus ancien
  listByUser(userId: string, page: number, pageSize: number): Promise<Page<Mission>>;
  findMissionById(id: string): Promise<Mission | null>;
}
