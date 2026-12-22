import { templateReport } from '../domain/battle-narrator.js';
import type { BattleNarrator, BattleSummary } from '../domain/battle-narrator.js';

export class TemplateNarrator implements BattleNarrator {
  async narrate(summary: BattleSummary): Promise<string> {
    return templateReport(summary);
  }
}
