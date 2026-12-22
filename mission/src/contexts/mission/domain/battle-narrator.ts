export interface BattleSummary {
  territoryName: string;
  success: boolean;
  attackPower: number;
  defense: number;
  roll: number;
  lost: number;
  loot: number;
  units: { name: string; qty: number }[];
}

// Écrit le texte du rapport. Le résultat du combat est déjà décidé par le domaine.
export interface BattleNarrator {
  narrate(summary: BattleSummary, requestId?: string): Promise<string>;
}

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;

// Rapport par défaut (et de secours si le conseiller échoue)
export function templateReport(s: BattleSummary): string {
  return (
    `${s.success ? 'Victoire' : 'Défaite'} sur ${s.territoryName} : ` +
    `puissance ${s.attackPower} x ${s.roll} contre une défense de ${s.defense}. ` +
    `Pertes : ${plural(s.lost, 'unité')}. Butin : ${s.loot} or.`
  );
}
