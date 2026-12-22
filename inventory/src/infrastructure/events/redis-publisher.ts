import { randomUUID } from 'node:crypto';
import { createClient } from 'redis';
import type { EventPublisher } from '../../shared/event-publisher.js';

/**
 * Publie les événements dans un Redis Stream (XADD).
 * Champs du message : type et event (l'enveloppe en JSON).
 */
export class RedisEventPublisher implements EventPublisher {
  private readonly client;

  constructor(
    url: string,
    private readonly stream: string
  ) {
    this.client = createClient({ url });
    // Sans ce handler, une erreur Redis ferait planter le process
    this.client.on('error', () => {});
  }

  async connect(): Promise<void> {
    await this.client.connect();
  }

  async publish(type: string, payload: object, requestId?: string): Promise<void> {
    const envelope = {
      id: randomUUID(),
      type,
      occurredAt: new Date().toISOString(),
      requestId,
      payload,
    };
    await this.client.xAdd(this.stream, '*', { type, event: JSON.stringify(envelope) });
  }

  async close(): Promise<void> {
    if (this.client.isOpen) await this.client.quit();
  }
}
