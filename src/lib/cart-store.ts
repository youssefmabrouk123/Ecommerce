import { LIMITS } from '@/config/shop';
import { isKitId, type KitId } from '@/engine/kits';
import type { CartLine, ShopInfo } from '@/shared/types';
import { createStore } from './store';

const accept = (stored: unknown): CartLine[] | null =>
  Array.isArray(stored)
    ? stored.filter((l): l is CartLine => isKitId(l?.kit) && Number.isInteger(l?.quantity) && l.quantity > 0 && l.quantity <= LIMITS.perOrder)
    : null;

const EMPTY: CartLine[] = [];
const store = createStore<CartLine[]>('cart', EMPTY, accept);

export const useCart = store.use;
export const clearCart = () => store.set([]);

export function setQuantity(kit: KitId, quantity: number) {
  const lines = store.get().filter((l) => l.kit !== kit);
  if (quantity > 0) lines.push({ kit, quantity: Math.min(quantity, LIMITS.perOrder) });
  // keep the order in which kits were added
  const order = store.get().map((l) => l.kit);
  lines.sort((a, b) => (order.indexOf(a.kit) + 1 || 99) - (order.indexOf(b.kit) + 1 || 99));
  store.set(lines);
}
export function addToCart(kit: KitId, quantity = 1) {
  setQuantity(kit, (store.get().find((l) => l.kit === kit)?.quantity ?? 0) + quantity);
}

export const countUnits = (lines: CartLine[]) => lines.reduce((n, l) => n + l.quantity, 0);

/** Same rule as the server, which has the last word. */
export function totals(lines: CartLine[], shop: Pick<ShopInfo, 'price' | 'shipping' | 'freeShippingFrom'>) {
  const subtotal = countUnits(lines) * shop.price;
  const shipping = subtotal === 0 || subtotal >= shop.freeShippingFrom ? 0 : shop.shipping;
  return { subtotal, shipping, total: subtotal + shipping, missing: Math.max(0, shop.freeShippingFrom - subtotal) };
}
