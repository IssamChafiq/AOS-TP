export type CartStatus = 'OPEN' | 'CHECKED_OUT';

export interface CartItem {
  unitId: string;
  name: string;
  qty: number;
  price: number;
}

export interface Cart {
  id: string;
  userId: string;
  status: CartStatus;
  items: CartItem[];
  createdAt: Date;
  updatedAt: Date;
}

// Total du panier : somme de qty * price
export function cartTotal(cart: Pick<Cart, 'items'>): number {
  return cart.items.reduce((sum, item) => sum + item.qty * item.price, 0);
}
