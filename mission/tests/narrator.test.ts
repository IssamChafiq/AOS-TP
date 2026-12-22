import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import type { BattleNarrator } from '../src/contexts/mission/domain/battle-narrator.js';
import { LlmNarrator } from '../src/contexts/mission/infrastructure/llm-narrator.js';
import { makeApp, tokenFor } from './helpers.js';

const bearer = `Bearer ${tokenFor('u1')}`;
const attack = (app: Parameters<typeof request>[0]) =>
  request(app).post('/api/v1/missions').set('Authorization', bearer).send({ territoryId: 't1' });

describe('Conseiller dans POST /missions', () => {
  it('utilise le texte du conseiller', async () => {
    const narrator: BattleNarrator = { narrate: async () => 'Rapport du conseiller' };
    const res = await attack(makeApp({ narrator }).app);
    expect(res.status).toBe(201);
    expect(res.body.report).toBe('Rapport du conseiller');
  });

  it('retombe sur le texte par défaut si le conseiller échoue', async () => {
    const narrator: BattleNarrator = {
      narrate: async () => {
        throw new Error('panne');
      },
    };
    const res = await attack(makeApp({ narrator }).app);
    expect(res.status).toBe(201);
    expect(res.body.report).toMatch(/^(Victoire|Défaite)/);
  });

  it('retombe sur le texte par défaut si la réponse est vide', async () => {
    const res = await attack(makeApp({ narrator: { narrate: async () => '  ' } }).app);
    expect(res.status).toBe(201);
    expect(res.body.report).toMatch(/^(Victoire|Défaite)/);
  });
});

describe('LlmNarrator', () => {
  afterEach(() => vi.unstubAllGlobals());

  const summary = {
    territoryName: 'Colline',
    success: true,
    attackPower: 50,
    defense: 40,
    roll: 1,
    lost: 1,
    loot: 20,
    units: [{ name: 'Fantassin', qty: 10 }],
  };
  const make = (timeoutMs = 3000) =>
    new LlmNarrator({ url: 'http://llm.test/v1/chat', apiKey: 'cle-test', model: 'mon-modele', timeoutMs });

  it('lit la réponse et envoie la clé et le modèle', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ choices: [{ message: { content: '  Belle victoire.  ' } }] }), { status: 200 })
    );
    vi.stubGlobal('fetch', fetchMock);
    expect(await make().narrate(summary)).toBe('Belle victoire.');
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('http://llm.test/v1/chat');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer cle-test');
    expect(JSON.parse(init.body as string).model).toBe('mon-modele');
  });

  it('échoue si le statut n\'est pas OK', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('erreur', { status: 500 })));
    await expect(make().narrate(summary)).rejects.toThrow();
  });

  it('échoue si le délai est dépassé', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener('abort', () => reject(new Error('abort')));
          })
      )
    );
    await expect(make(20).narrate(summary)).rejects.toThrow(/délai/);
  });
});
