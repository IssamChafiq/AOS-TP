import { fetchWithRetry } from '../../../infrastructure/http/fetch-with-retry.js';
import { logger } from '../../../infrastructure/logger.js';
import type { InventoryGateway, PlayerInventory } from '../domain/inventory-gateway.js';
import { InventoryUnavailable } from '../domain/mission.errors.js';

export interface HttpInventoryOptions {
  baseUrl: string;
  timeoutMs: number;
  retries: number;
  backoffMs?: number;
  fetchImpl?: typeof fetch;
}

/**
 * Appelle GET {INVENTORY_URL}/api/v1/inventory/me avec le jeton du joueur.
 * Toute erreur (réseau, 5xx, autre statut non OK) devient InventoryUnavailable.
 */
export class HttpInventoryGateway implements InventoryGateway {
  constructor(private readonly options: HttpInventoryOptions) {}

  async getMyInventory(authorization: string, requestId?: string): Promise<PlayerInventory> {
    const { baseUrl, ...retryOptions } = this.options;
    const url = `${baseUrl}/api/v1/inventory/me`;
    const headers: Record<string, string> = { Accept: 'application/json', Authorization: authorization };
    if (requestId) headers['X-Request-Id'] = requestId;

    try {
      const res = await fetchWithRetry(url, { headers }, retryOptions);
      if (!res.ok) {
        logger.error({ status: res.status, url }, 'Inventory a répondu une erreur');
        throw new InventoryUnavailable();
      }
      return (await res.json()) as PlayerInventory;
    } catch (err) {
      if (err instanceof InventoryUnavailable) throw err;
      logger.error({ err, url }, 'Inventory injoignable');
      throw new InventoryUnavailable();
    }
  }
}
