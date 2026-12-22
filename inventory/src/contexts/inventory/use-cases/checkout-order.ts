import type { ArmoryCatalog, CatalogUnit } from '../domain/armory-catalog.js';
import type { OwnedUnit } from '../domain/inventory.js';
import type { InventoryRepository } from '../domain/inventory.repository.js';
import { cancel, markDelivered, markPaid } from '../domain/order.js';
import type { CancelReason, Order } from '../domain/order.js';
import type { OrderRepository } from '../domain/order.repository.js';
import type { PaymentGateway } from '../domain/payment-gateway.js';
import type { ShopStore } from '../domain/shop.store.js';
import type { EventPublisher } from '../../../shared/event-publisher.js';

export interface CartCheckedOut {
  cartId: string;
  userId: string;
  items: { unitId: string; qty: number; price: number }[];
  total: number;
  simulate?: string;
}

/**
 * Traite l'événement cart.checked_out : création de la commande, vérifications,
 * paiement puis livraison des unités.
 * Si armory ou payment sont injoignables, on lance une erreur (l'événement sera rejoué).
 */
export class CheckoutOrder {
  constructor(
    private readonly orders: OrderRepository,
    private readonly inventory: InventoryRepository,
    private readonly store: ShopStore,
    private readonly armory: ArmoryCatalog,
    private readonly payment: PaymentGateway,
    private readonly events: EventPublisher,
    private readonly startingGold: number
  ) {}

  async execute(data: CartCheckedOut, requestId?: string): Promise<void> {
    // Idempotence supplémentaire : une commande déjà terminée pour ce panier, on ne fait rien.
    // Si elle est encore PENDING (erreur lors d'un essai précédent), on la reprend.
    const existing = await this.orders.findByCartId(data.cartId);
    if (existing && existing.status !== 'PENDING') return;

    const now = new Date();
    let order: Order = existing ?? {
      id: crypto.randomUUID(),
      userId: data.userId,
      cartId: data.cartId,
      items: data.items.map((i) => ({
        unitId: i.unitId,
        name: 'Unité inconnue',
        attack: 0,
        qty: i.qty,
        price: i.price,
      })),
      total: data.total,
      status: 'PENDING',
      createdAt: now,
      updatedAt: now,
    };

    // Vérification des unités auprès d'armory
    const catalog = new Map<string, CatalogUnit>();
    let reason: CancelReason | undefined;
    for (const item of data.items) {
      const unit = await this.armory.getUnit(item.unitId, requestId);
      if (!unit) {
        reason ??= 'UNKNOWN_UNIT';
        continue;
      }
      catalog.set(item.unitId, unit);
      if (unit.price !== item.price) reason ??= 'PRICE_MISMATCH';
    }
    order = {
      ...order,
      items: order.items.map((i) => {
        const unit = catalog.get(i.unitId);
        return unit ? { ...i, name: unit.name, attack: unit.attack } : i;
      }),
    };

    await this.orders.save(order);
    if (!existing) {
      await this.events.publish(
        'order.created',
        { orderId: order.id, userId: order.userId, total: order.total },
        requestId
      );
    }

    if (reason) return this.cancelOrder(order, reason, requestId);

    const wallet = await this.inventory.getOrCreateWallet(data.userId, this.startingGold);
    if (wallet.gold < order.total) return this.cancelOrder(order, 'INSUFFICIENT_GOLD', requestId);

    const result = await this.payment.pay({
      orderId: order.id,
      userId: order.userId,
      amount: order.total,
      simulate: data.simulate,
      requestId,
    });
    if (result.status === 'FAILED') return this.cancelOrder(order, 'PAYMENT_FAILED', requestId);

    // Paiement réussi : débit de l'or et statut PAID dans une transaction
    order = markPaid(order, result.id);
    await this.store.payAndDebit(order, this.startingGold);
    await this.events.publish(
      'order.paid',
      { orderId: order.id, userId: order.userId, total: order.total, paymentId: result.id },
      requestId
    );

    // Livraison des unités et statut DELIVERED dans une transaction
    const units: OwnedUnit[] = order.items.map((i) => ({
      unitId: i.unitId,
      name: i.name,
      category: catalog.get(i.unitId)?.category ?? 'unknown',
      attack: i.attack,
      qty: i.qty,
    }));
    order = markDelivered(order);
    await this.store.deliver(order, units);
  }

  private async cancelOrder(order: Order, reason: CancelReason, requestId?: string): Promise<void> {
    const cancelled = cancel(order, reason);
    await this.orders.save(cancelled);
    await this.events.publish(
      'order.cancelled',
      { orderId: order.id, userId: order.userId, reason },
      requestId
    );
  }
}
