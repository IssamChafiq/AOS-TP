import { describe, it, expect } from 'vitest';
import jwt from 'jsonwebtoken';
import { HttpPaymentGateway } from '../src/contexts/inventory/infrastructure/http-payment-gateway.js';
import { envelope, makeShop, secret, issuer, STARTING_GOLD } from './helpers.js';

const checkout = (over: object = {}) => ({
  cartId: 'cart-1',
  userId: 'user-1',
  items: [{ unitId: 'u-knight', qty: 2, price: 100 }],
  total: 200,
  ...over,
});

describe('cart.checked_out', () => {
  it('achat réussi : commande livrée, or débité, unités ajoutées', async () => {
    const s = makeShop();
    await s.handlers.handle(envelope('cart.checked_out', checkout()));

    const order = await s.orders.findByCartId('cart-1');
    expect(order?.status).toBe('DELIVERED');
    expect(order?.paymentId).toBe('pay-1');
    expect((await s.inventory.getOrCreateWallet('user-1', STARTING_GOLD)).gold).toBe(800);
    const units = await s.inventory.listUnits('user-1');
    expect(units).toHaveLength(1);
    expect(units[0]).toMatchObject({ unitId: 'u-knight', name: 'Chevalier', qty: 2 });
    expect(s.events.events.map((e) => e.type)).toEqual(['order.created', 'order.paid']);
    expect(s.payment.calls[0]).toMatchObject({ amount: 200, requestId: 'req-1' });
  });

  it('or insuffisant : commande annulée, or inchangé', async () => {
    const s = makeShop();
    await s.handlers.handle(
      envelope('cart.checked_out', checkout({ items: [{ unitId: 'u-knight', qty: 20, price: 100 }], total: 2000 }))
    );
    const order = await s.orders.findByCartId('cart-1');
    expect(order).toMatchObject({ status: 'CANCELLED', reason: 'INSUFFICIENT_GOLD' });
    expect((await s.inventory.getOrCreateWallet('user-1', STARTING_GOLD)).gold).toBe(STARTING_GOLD);
    expect(s.payment.calls).toHaveLength(0);
    expect(s.events.events.map((e) => e.type)).toEqual(['order.created', 'order.cancelled']);
  });

  it('paiement refusé : commande annulée PAYMENT_FAILED', async () => {
    const s = makeShop();
    s.payment.status = 'FAILED';
    await s.handlers.handle(envelope('cart.checked_out', checkout({ simulate: 'fail' })));
    const order = await s.orders.findByCartId('cart-1');
    expect(order).toMatchObject({ status: 'CANCELLED', reason: 'PAYMENT_FAILED' });
    expect((await s.inventory.getOrCreateWallet('user-1', STARTING_GOLD)).gold).toBe(STARTING_GOLD);
    expect(s.payment.calls[0]?.simulate).toBe('fail');
    expect(s.events.events.at(-1)).toMatchObject({
      type: 'order.cancelled',
      payload: { reason: 'PAYMENT_FAILED' },
    });
  });

  it('prix différent : PRICE_MISMATCH', async () => {
    const s = makeShop();
    await s.handlers.handle(
      envelope('cart.checked_out', checkout({ items: [{ unitId: 'u-knight', qty: 2, price: 50 }], total: 100 }))
    );
    expect(await s.orders.findByCartId('cart-1')).toMatchObject({
      status: 'CANCELLED',
      reason: 'PRICE_MISMATCH',
    });
  });

  it('unité inconnue : UNKNOWN_UNIT', async () => {
    const s = makeShop();
    await s.handlers.handle(
      envelope('cart.checked_out', checkout({ items: [{ unitId: 'u-ghost', qty: 1, price: 10 }], total: 10 }))
    );
    expect(await s.orders.findByCartId('cart-1')).toMatchObject({
      status: 'CANCELLED',
      reason: 'UNKNOWN_UNIT',
    });
  });

  it('même événement deux fois : ignoré', async () => {
    const s = makeShop();
    const e = envelope('cart.checked_out', checkout(), 'evt-1');
    await s.handlers.handle(e);
    await s.handlers.handle(e);
    expect(s.events.events.filter((x) => x.type === 'order.created')).toHaveLength(1);
    expect((await s.inventory.getOrCreateWallet('user-1', STARTING_GOLD)).gold).toBe(800);
  });

  it('même panier dans un autre événement : pas de deuxième commande', async () => {
    const s = makeShop();
    await s.handlers.handle(envelope('cart.checked_out', checkout()));
    await s.handlers.handle(envelope('cart.checked_out', checkout()));
    expect(s.payment.calls).toHaveLength(1);
  });

  it('payment injoignable : erreur, événement non marqué traité', async () => {
    const s = makeShop();
    s.payment.pay = async () => {
      throw new Error('down');
    };
    const e = envelope('cart.checked_out', checkout(), 'evt-2');
    await expect(s.handlers.handle(e)).rejects.toThrow();
    expect(await s.store.isProcessed('evt-2')).toBe(false);
  });
});

describe('mission.resolved et turn.ended', () => {
  it('retire les unités perdues (pas sous 0) et ajoute le butin', async () => {
    const s = makeShop();
    s.inventory.seedUnits('user-1', [
      { unitId: 'u-knight', name: 'Chevalier', category: 'infantry', attack: 10, qty: 3 },
      { unitId: 'u-archer', name: 'Archer', category: 'ranged', attack: 5, qty: 1 },
    ]);
    await s.handlers.handle(
      envelope('mission.resolved', {
        userId: 'user-1',
        success: true,
        loot: 150,
        losses: [
          { unitId: 'u-knight', qty: 1 },
          { unitId: 'u-archer', qty: 5 },
        ],
      })
    );
    const units = await s.inventory.listUnits('user-1');
    expect(units).toHaveLength(1);
    expect(units[0]).toMatchObject({ unitId: 'u-knight', qty: 2 });
    expect((await s.inventory.getOrCreateWallet('user-1', STARTING_GOLD)).gold).toBe(STARTING_GOLD + 150);
  });

  it('turn.ended ajoute le revenu', async () => {
    const s = makeShop();
    await s.handlers.handle(envelope('turn.ended', { userId: 'user-2', turn: 3, income: 40 }));
    expect((await s.inventory.getOrCreateWallet('user-2', STARTING_GOLD)).gold).toBe(STARTING_GOLD + 40);
  });

  it('type inconnu : ignoré sans erreur', async () => {
    const s = makeShop();
    await expect(s.handlers.handle(envelope('autre.chose', {}))).resolves.toBeUndefined();
  });
});

describe('HttpPaymentGateway', () => {
  it('envoie un JWT de service valide et le bon corps', async () => {
    let seen: { url: string; init: RequestInit } | undefined;
    const fetchImpl = (async (url: string, init: RequestInit) => {
      seen = { url, init };
      return new Response(JSON.stringify({ id: 'pay-9', status: 'SUCCEEDED' }), { status: 201 });
    }) as unknown as typeof fetch;
    const gateway = new HttpPaymentGateway({
      baseUrl: 'http://payment:3000',
      jwtSecret: secret,
      jwtIssuer: issuer,
      timeoutMs: 500,
      retries: 0,
      fetchImpl,
    });

    const res = await gateway.pay({ orderId: 'o-1', userId: 'user-1', amount: 200, simulate: 'fail', requestId: 'r-1' });
    expect(res).toEqual({ id: 'pay-9', status: 'SUCCEEDED' });
    expect(seen?.url).toBe('http://payment:3000/api/v1/payments');
    const headers = seen?.init.headers as Record<string, string>;
    const token = headers.Authorization?.replace('Bearer ', '') ?? '';
    const decoded = jwt.verify(token, secret, { issuer }) as jwt.JwtPayload;
    expect(decoded.sub).toBe('user-1');
    expect(decoded.role).toBe('user');
    expect(headers['X-Request-Id']).toBe('r-1');
    expect(JSON.parse(seen?.init.body as string)).toEqual({
      referenceId: 'o-1',
      amountCents: 200,
      currency: 'EUR',
      simulate: 'fail',
    });
  });
});
