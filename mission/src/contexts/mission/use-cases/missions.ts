import type { AuthUser } from '../../../infrastructure/http/auth.middleware.js';
import type { Mission, MissionRepository } from '../domain/mission.js';
import { MissionForbidden, MissionNotFound } from '../domain/mission.errors.js';
import type { Page } from '../domain/territory.js';

export class ListMissions {
  constructor(private readonly missions: MissionRepository) {}

  execute(userId: string, page: number, pageSize: number): Promise<Page<Mission>> {
    return this.missions.listByUser(userId, page, pageSize);
  }
}

export class GetMission {
  constructor(private readonly missions: MissionRepository) {}

  async execute(id: string, user: AuthUser): Promise<Mission> {
    const mission = await this.missions.findMissionById(id);
    if (!mission) throw new MissionNotFound(id);
    if (mission.userId !== user.id && user.role !== 'admin') throw new MissionForbidden();
    return mission;
  }
}
