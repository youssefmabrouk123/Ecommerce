import { z } from 'zod';
import { DEFAULTS } from '@/config/shop';
import { KITS, type KitId } from '@/engine/kits';
import type { Seller, ShopInfo } from '@/shared/types';
import { database } from './db';
import { cardPaymentReady } from './konnect';

const text = (max: number) => z.string().trim().max(max).default('');

export const sellerSchema = z.object({
  legalName: text(120),
  taxId: text(40),
  registry: text(40),
  address: text(200),
  phone: text(20),
  whatsapp: text(20),
  email: text(120),
  instagram: text(60),
  facebook: text(120),
});

export const pricesSchema = z.object({
  price: z.number().int().min(1000).max(10_000_000),
  shipping: z.number().int().min(0).max(1_000_000),
  freeShippingFrom: z.number().int().min(0).max(100_000_000),
});
export type Prices = z.infer<typeof pricesSchema>;

function read<T>(key: string, schema: z.ZodType<T>, fallback: unknown): T {
  const row = database().prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined;
  const parsed = schema.safeParse(row ? JSON.parse(row.value) : fallback);
  return parsed.success ? parsed.data : schema.parse(fallback);
}
function write(key: string, value: unknown) {
  database()
    .prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value')
    .run(key, JSON.stringify(value));
}

export const getPrices = (): Prices => read('prices', pricesSchema, DEFAULTS);
export const setPrices = (prices: Prices) => write('prices', pricesSchema.parse(prices));
export const getSeller = (): Seller => read('seller', sellerSchema, {}) as Seller;
export const setSeller = (seller: Seller) => write('seller', sellerSchema.parse(seller));

export function getStock(): { kit: KitId; units: number; active: boolean }[] {
  const rows = database().prepare('SELECT id, stock, active FROM kits').all() as { id: string; stock: number; active: number }[];
  return KITS.map(({ id }) => {
    const row = rows.find((r) => r.id === id);
    return { kit: id, units: row?.stock ?? 0, active: Boolean(row?.active) };
  });
}
export function setStock(kit: KitId, units: number, active: boolean) {
  database().prepare('UPDATE kits SET stock = ?, active = ? WHERE id = ?').run(units, active ? 1 : 0, kit);
}

export function getShop(): ShopInfo {
  return {
    ...getPrices(),
    stock: Object.fromEntries(getStock().map((s) => [s.kit, s.active ? s.units : 0])) as Record<KitId, number>,
    cardPayment: cardPaymentReady(),
    seller: getSeller(),
  };
}
