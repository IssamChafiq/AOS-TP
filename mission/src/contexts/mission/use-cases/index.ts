import type { CreateMission } from './create-mission.js';
import type { GetMission, ListMissions } from './missions.js';
import type { EndTurn, GetPlayer } from './player.js';
import type { GetTerritory, ListTerritories } from './territories.js';

export interface MissionUseCases {
  listTerritories: ListTerritories;
  getTerritory: GetTerritory;
  createMission: CreateMission;
  listMissions: ListMissions;
  getMission: GetMission;
  getPlayer: GetPlayer;
  endTurn: EndTurn;
}
