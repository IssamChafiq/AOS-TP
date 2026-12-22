import { hostname } from 'node:os';
import { createClient } from 'redis';
import { logger } from '../logger.js';

export interface StreamEnvelope {
  id: string;
  type: string;
  occurredAt?: string;
  requestId?: string;
  payload: unknown;
}

export type EnvelopeHandler = (envelope: StreamEnvelope) => Promise<void>;

/**
 * Lit un Redis Stream avec un consumer group (XREADGROUP).
 * Le message est acquitté (XACK) seulement si le traitement a réussi.
 * En cas d'erreur, il reste en attente (pending) et n'est pas acquitté.
 */
export class RedisEventConsumer {
  private readonly client;
  private readonly consumer = `${hostname()}-${process.pid}`;
  private running = false;
  private loop?: Promise<void>;

  constructor(
    url: string,
    private readonly stream: string,
    private readonly group: string,
    private readonly handler: EnvelopeHandler
  ) {
    // Connexion dédiée : les lectures bloquantes ne gênent personne d'autre
    this.client = createClient({ url });
    this.client.on('error', (err) => logger.error({ err }, 'Erreur Redis (consumer)'));
  }

  async start(): Promise<void> {
    await this.client.connect();
    try {
      await this.client.xGroupCreate(this.stream, this.group, '0', { MKSTREAM: true });
    } catch (err) {
      // BUSYGROUP : le groupe existe déjà, c'est normal
      if (!String(err).includes('BUSYGROUP')) throw err;
    }
    this.running = true;
    this.loop = this.run();
  }

  private async run(): Promise<void> {
    while (this.running) {
      try {
        const res = await this.client.xReadGroup(
          this.group,
          this.consumer,
          { key: this.stream, id: '>' },
          { COUNT: 10, BLOCK: 5000 }
        );
        for (const stream of res ?? []) {
          for (const message of stream.messages) {
            await this.process(message.id, message.message);
          }
        }
      } catch (err) {
        if (!this.running) break;
        logger.error({ err }, 'Erreur de lecture du stream');
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }
  }

  private async process(messageId: string, fields: Record<string, string>): Promise<void> {
    try {
      const envelope = JSON.parse(fields.event ?? '') as StreamEnvelope;
      await this.handler(envelope);
    } catch (err) {
      logger.error({ err, messageId }, 'Traitement de l\'événement échoué, message non acquitté');
      return;
    }
    await this.client.xAck(this.stream, this.group, messageId);
  }

  async stop(): Promise<void> {
    this.running = false;
    // On coupe la connexion pour sortir de la lecture bloquante
    if (this.client.isOpen) await this.client.disconnect();
    await this.loop;
  }
}
