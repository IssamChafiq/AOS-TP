export interface RetryOptions {
  // Durée maximale d'une tentative, en millisecondes
  timeoutMs: number;
  // Nombre de nouvelles tentatives après la première
  retries: number;
  // Attente de base entre deux tentatives (attente = backoffMs * numéro de tentative)
  backoffMs?: number;
  fetchImpl?: typeof fetch;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Appel HTTP avec timeout et nouvelles tentatives.
 * On réessaie sur erreur réseau, timeout et réponse 5xx. Jamais sur 4xx.
 * Après la dernière tentative : une erreur réseau est relancée (throw),
 * une réponse 5xx est renvoyée telle quelle (à l'appelant de la traiter).
 */
export async function fetchWithRetry(
  url: string,
  init: RequestInit,
  options: RetryOptions
): Promise<Response> {
  const { timeoutMs, retries, backoffMs = 100, fetchImpl = globalThis.fetch } = options;

  for (let attempt = 0; ; attempt++) {
    const last = attempt >= retries;
    try {
      const res = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
      if (res.status < 500 || last) return res;
    } catch (err) {
      if (last) throw err;
    }
    await wait(backoffMs * (attempt + 1));
  }
}
