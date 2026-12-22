/**
 * Port pour publier un événement métier (implémenté par Redis en prod, par un faux en test).
 */
export interface EventPublisher {
  publish(type: string, payload: object, requestId?: string): Promise<void>;
}
