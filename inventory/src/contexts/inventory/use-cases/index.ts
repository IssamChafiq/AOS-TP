import type { GetInventory } from './get-inventory.js';
import type { GetOrder, GetOrderSummary, ListOrders } from './orders.js';

export interface InventoryUseCases {
  listOrders: ListOrders;
  getOrder: GetOrder;
  getOrderSummary: GetOrderSummary;
  getInventory: GetInventory;
}
