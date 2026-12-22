export interface CombatUnit {
  unitId: string;
  attack: number;
  qty: number;
}

export interface Loss {
  unitId: string;
  qty: number;
}

export interface CombatResult {
  attackPower: number;
  success: boolean;
  losses: Loss[];
  loot: number;
}

// Jet aléatoire entre 0.80 et 1.20 (2 décimales). Le hasard est injecté pour les tests.
export function rollFrom(random: () => number): number {
  return Math.round((0.8 + random() * 0.4) * 100) / 100;
}

/**
 * Combat pur : aucune aléa ici, le jet (roll) est donné en paramètre.
 * Victoire : on perd 10 % des unités (arrondi bas). Défaite : 30 % (arrondi haut).
 */
export function resolveCombat(
  units: CombatUnit[],
  defense: number,
  loot: number,
  roll: number
): CombatResult {
  const attackPower = units.reduce((sum, u) => sum + u.qty * u.attack, 0);
  const success = attackPower * roll >= defense;
  const losses = units
    .map((u) => ({
      unitId: u.unitId,
      qty: success ? Math.floor(u.qty * 0.1) : Math.ceil(u.qty * 0.3),
    }))
    .filter((l) => l.qty > 0);
  return { attackPower, success, losses, loot: success ? loot : 0 };
}
