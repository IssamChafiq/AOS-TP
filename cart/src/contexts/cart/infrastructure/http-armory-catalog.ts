import { fetchWithRetry } from '../../../infrastructure/http/fetch-with-retry.js';
import { logger } from '../../../infrastructure/logger.js';
import type { ArmoryCatalog, CatalogUnit } from '../domain/armory-catalog.js';
import { ArmoryUnavailableError } from '../domain/cart.errors.js';

export interface HttpArmoryOptions {
  baseUrl: string;
  timeoutMs: number;
  retries: number;
  backoffMs?: number;
  fetchImpl?: typeof fetch;
}

/**
 * Appelle GET {ARMORY_URL}/api/v1/units/:id (route publique)
 */
export class HttpArmoryCatalog implements ArmoryCatalog {
  constructor(private readonly options: HttpArmoryOptions) {}

  async getUnit(unitId: string, requestId?: string): Promise<CatalogUnit | null> {
    const { baseUrl, ...retryOptions } = this.options;
    const url = `${baseUrl}/api/v1/units/${encodeURIComponent(unitId)}`;
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (requestId) headers['X-Request-Id'] = requestId;

    let res: Response;
    try {
      res = await fetchWithRetry(url, { headers }, retryOptions);
    } catch (err) {
      logger.error({ err, url }, 'Appel à armory impossible');
      throw new ArmoryUnavailableError();
    }

    if (res.status === 404) return null;
    if (!res.ok) {
      logger.error({ status: res.status, url }, 'Armory a répondu une erreur');
      throw new ArmoryUnavailableError();
    }
    const unit = (await res.json()) as CatalogUnit;
    return { id: unit.id, name: unit.name, price: unit.price };
  }
}
