export interface OwnedUnit {
  unitId: string;
  name: string;
  category: string;
  attack: number;
  qty: number;
}

export interface Wallet {
  userId: string;
  gold: number;
}

// Puissance d'attaque : somme de qty * attack
export function attackPower(units: Pick<OwnedUnit, 'qty' | 'attack'>[]): number {
  return units.reduce((sum, u) => sum + u.qty * u.attack, 0);
}
