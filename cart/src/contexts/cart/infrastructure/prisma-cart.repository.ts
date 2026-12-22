import type { PrismaClient } from '@prisma/client';
import type { Cart, CartStatus } from '../domain/cart.js';
import type { CartRepository } from '../domain/cart.repository.js';

type Row = {
  id: string;
  userId: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  items: { unitId: string; name: string; qty: number; price: number }[];
};

const toCart = (row: Row): Cart => ({
  id: row.id,
  userId: row.userId,
  status: row.status as CartStatus,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
  items: row.items.map(({ unitId, name, qty, price }) => ({ unitId, name, qty, price })),
});

const withItems = { items: { orderBy: { id: 'asc' as const } } };

export class PrismaCartRepository implements CartRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findOpenByUser(userId: string): Promise<Cart | null> {
    const row = await this.prisma.cart.findFirst({
      where: { userId, status: 'OPEN' },
      include: withItems,
    });
    return row ? toCart(row) : null;
  }

  async create(userId: string): Promise<Cart> {
    const row = await this.prisma.cart.create({
      data: { userId, status: 'OPEN' },
      include: withItems,
    });
    return toCart(row);
  }

  // On remplace les articles par ceux du panier (simple et suffisant ici)
  async save(cart: Cart): Promise<Cart> {
    const [, row] = await this.prisma.$transaction([
      this.prisma.cartItem.deleteMany({ where: { cartId: cart.id } }),
      this.prisma.cart.update({
        where: { id: cart.id },
        data: {
          status: cart.status,
          items: { create: cart.items.map(({ unitId, name, qty, price }) => ({ unitId, name, qty, price })) },
        },
        include: withItems,
      }),
    ]);
    return toCart(row);
  }
}
