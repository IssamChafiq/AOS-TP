import { describe, it, expect, vi } from 'vitest';
import { fetchWithRetry } from '../src/infrastructure/http/fetch-with-retry.js';

const opts = { timeoutMs: 50, retries: 2, backoffMs: 0 };
const reply = (status: number) => new Response('{}', { status });

describe('fetchWithRetry', () => {
  it('réessaie sur 503 puis renvoie 200', async () => {
    const fetchImpl = vi.fn().mockResolvedValueOnce(reply(503)).mockResolvedValueOnce(reply(200));
    const res = await fetchWithRetry('http://x', {}, { ...opts, fetchImpl });
    expect(res.status).toBe(200);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('ne réessaie pas sur 404', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(reply(404));
    const res = await fetchWithRetry('http://x', {}, { ...opts, fetchImpl });
    expect(res.status).toBe(404);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('réessaie sur erreur réseau', async () => {
    const fetchImpl = vi.fn().mockRejectedValueOnce(new TypeError('fetch failed')).mockResolvedValueOnce(reply(200));
    const res = await fetchWithRetry('http://x', {}, { ...opts, fetchImpl });
    expect(res.status).toBe(200);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('réessaie sur timeout puis lève l erreur à la fin', async () => {
    // Ce faux fetch ne répond jamais : il échoue quand le signal expire
    const fetchImpl = vi.fn(
      (_url: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
        })
    );
    await expect(fetchWithRetry('http://x', {}, { ...opts, timeoutMs: 10, fetchImpl })).rejects.toBeDefined();
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it('renvoie la dernière réponse 5xx après les tentatives', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(reply(502));
    const res = await fetchWithRetry('http://x', {}, { ...opts, fetchImpl });
    expect(res.status).toBe(502);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });
});
