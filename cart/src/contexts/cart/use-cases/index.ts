import type { AddItem } from './add-item.js';
import type { Checkout } from './checkout.js';
import type { GetCart } from './get-cart.js';
import type { RemoveItem } from './remove-item.js';

export interface CartUseCases {
  getCart: GetCart;
  addItem: AddItem;
  removeItem: RemoveItem;
  checkout: Checkout;
}
