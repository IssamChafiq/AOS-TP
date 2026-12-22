import type { ArmoryCatalog } from '../domain/armory-catalog.js';
import type { Cart } from '../domain/cart.js';
import { UnitNotFoundError } from '../domain/cart.errors.js';
import type { CartRepository } from '../domain/cart.repository.js';
import { GetCart } from './get-cart.js';

export interface AddItemInput {
  userId: string;
  unitId: string;
  qty: number;
  requestId?: string;
}

/**
 * Ajoute une unité au panier. Le nom et le prix viennent d'armory (copie au moment de l'ajout).
 * Si l'unité est déjà dans le panier, on additionne les quantités et on garde le premier prix.
 */
export class AddItem {
  private readonly getCart: GetCart;

  constructor(
    private readonly repo: CartRepository,
    private readonly catalog: ArmoryCatalog
  ) {
    this.getCart = new GetCart(repo);
  }

  async execute(input: AddItemInput): Promise<Cart> {
    const unit = await this.catalog.getUnit(input.unitId, input.requestId);
    if (!unit) throw new UnitNotFoundError(input.unitId);

    const cart = await this.getCart.execute(input.userId);
    const existing = cart.items.find((i) => i.unitId === unit.id);
    if (existing) existing.qty += input.qty;
    else cart.items.push({ unitId: unit.id, name: unit.name, qty: input.qty, price: unit.price });

    return this.repo.save(cart);
  }
}
