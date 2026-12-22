import { describe, it, expect } from 'vitest';
import { resolveCombat, rollFrom } from '../src/contexts/mission/domain/combat.js';

const units = [
  { unitId: 'a', attack: 5, qty: 15 },
  { unitId: 'b', attack: 10, qty: 5 },
];

describe('resolveCombat', () => {
  it('additionne qty * attack', () => {
    expect(resolveCombat(units, 1000, 50, 1).attackPower).toBe(125);
  });

  it('gagne quand le jet fait passer la puissance au dessus de la défense', () => {
    expect(resolveCombat(units, 130, 50, 1).success).toBe(false);
    expect(resolveCombat(units, 130, 50, 1.05).success).toBe(true);
  });

  it('victoire : pertes de 10 % arrondies en bas, unités à 0 retirées, butin gagné', () => {
    const r = resolveCombat(units, 100, 50, 1);
    expect(r.success).toBe(true);
    // 15 -> 1, 5 -> 0 (retiré)
    expect(r.losses).toEqual([{ unitId: 'a', qty: 1 }]);
    expect(r.loot).toBe(50);
  });

  it('défaite : pertes de 30 % arrondies en haut, pas de butin', () => {
    const r = resolveCombat(
      [
        { unitId: 'a', attack: 1, qty: 5 },
        { unitId: 'b', attack: 1, qty: 1 },
      ],
      1000,
      50,
      1
    );
    expect(r.success).toBe(false);
    expect(r.losses).toEqual([
      { unitId: 'a', qty: 2 },
      { unitId: 'b', qty: 1 },
    ]);
    expect(r.loot).toBe(0);
  });
});

describe('rollFrom', () => {
  it('reste entre 0.8 et 1.2', () => {
    expect(rollFrom(() => 0)).toBe(0.8);
    expect(rollFrom(() => 0.9999999)).toBe(1.2);
    expect(rollFrom(() => 0.5)).toBe(1);
  });
});
