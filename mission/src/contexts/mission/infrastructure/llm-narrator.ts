import type { BattleNarrator, BattleSummary } from '../domain/battle-narrator.js';

export interface LlmNarratorOptions {
  url: string;
  apiKey: string;
  model: string;
  timeoutMs: number;
}

const SYSTEM_PROMPT =
  'Tu es un conseiller tactique. Écris un rapport de bataille court (3 phrases maximum) en français, ' +
  "sans inventer de chiffres : utilise seulement ceux qu'on te donne.";

// Un seul appel, sans nouvelle tentative : le joueur attend la réponse.
// Format "chat completions" compatible OpenAI (OpenAI, Ollama, etc.).
export class LlmNarrator implements BattleNarrator {
  constructor(private readonly options: LlmNarratorOptions) {}

  async narrate(summary: BattleSummary, requestId?: string): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.options.timeoutMs);
    try {
      const response = await fetch(this.options.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.options.apiKey}`,
          ...(requestId ? { 'X-Request-Id': requestId } : {}),
        },
        body: JSON.stringify({
          model: this.options.model,
          max_tokens: 200,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: describe(summary) },
          ],
        }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`Conseiller tactique : statut ${response.status}`);
      const data = (await response.json()) as { choices?: { message?: { content?: unknown } }[] };
      const content = data.choices?.[0]?.message?.content;
      if (typeof content !== 'string' || content.trim() === '') {
        throw new Error('Conseiller tactique : réponse sans texte');
      }
      return content.trim().slice(0, 500);
    } catch (err) {
      if (controller.signal.aborted) throw new Error('Conseiller tactique : délai dépassé');
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
}

function describe(s: BattleSummary): string {
  const units = s.units.map((u) => `${u.qty} ${u.name}`).join(', ');
  return (
    `Territoire attaqué : ${s.territoryName}. Résultat : ${s.success ? 'victoire' : 'défaite'}. ` +
    `Puissance d'attaque : ${s.attackPower}, jet : ${s.roll}, défense : ${s.defense}. ` +
    `Unités envoyées : ${units}. Unités perdues : ${s.lost}. Butin : ${s.loot} or.`
  );
}
