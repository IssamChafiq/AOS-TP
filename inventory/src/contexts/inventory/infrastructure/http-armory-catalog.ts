import { fetchWithRetry } from '../../../infrastructure/http/fetch-with-retry.js';
import { logger } from '../../../infrastructure/logger.js';
import type { ArmoryCatalog, CatalogUnit } from '../domain/armory-catalog.js';

export interface HttpArmoryOptions {
  baseUrl: string;
  timeoutMs: number;
  retries: number;
  backoffMs?: number;
  fetchImpl?: typeof fetch;
}

/**
 * Appelle GET {ARMORY_URL}/api/v1/units/:id (route publique).
 * Si armory est injoignable, on lance une erreur : l'événement sera rejoué plus tard.
 */
export class HttpArmoryCatalog implements ArmoryCatalog {
  constructor(private readonly options: HttpArmoryOptions) {}

  async getUnit(unitId: string, requestId?: string): Promise<CatalogUnit | null> {
    const { baseUrl, ...retryOptions } = this.options;
    const url = `${baseUrl}/api/v1/units/${encodeURIComponent(unitId)}`;
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (requestId) headers['X-Request-Id'] = requestId;

    const res = await fetchWithRetry(url, { headers }, retryOptions);
    if (res.status === 404) return null;
    if (!res.ok) {
      logger.error({ status: res.status, url }, 'Armory a répondu une erreur');
      throw new Error(`Armory indisponible (${res.status})`);
    }
    const unit = (await res.json()) as CatalogUnit;
    return {
      id: unit.id,
      name: unit.name,
      category: unit.category,
      attack: unit.attack,
      price: unit.price,
    };
  }
}
