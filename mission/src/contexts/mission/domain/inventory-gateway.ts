export interface InventoryUnit {
  unitId: string;
  name: string;
  category: string;
  attack: number;
  qty: number;
}

export interface PlayerInventory {
  userId: string;
  gold: number;
  units: InventoryUnit[];
  attackPower: number;
}

/**
 * Port vers le service inventory. Lance InventoryUnavailable si le service ne répond pas.
 */
export interface InventoryGateway {
  getMyInventory(authorization: string, requestId?: string): Promise<PlayerInventory>;
}
