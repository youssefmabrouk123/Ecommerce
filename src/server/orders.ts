import { randomBytes, randomInt } from 'node:crypto';
import { z } from 'zod';
import { parsePhone } from '@/config/format';
import { GOVERNORATES } from '@/config/governorates';
import { LIMITS } from '@/config/shop';
import { getKit, KITS, type KitId } from '@/engine/kits';
import type { AdminOrder, CartLine, OrderInput, OrderStatus, OrderView, PaymentMethod } from '@/shared/types';
import { database, now } from './db';
import { AppError } from './errors';
import { PAYMENT_MINUTES, readPayment, startPayment } from './konnect';
import { notify } from './notify';
import { getPrices, getStock } from './settings';

const kitIds = KITS.map((k) => k.id) as [KitId, ...KitId[]];
const line = z.string().trim();

export const linesSchema = z
  .array(z.object({ kit: z.enum(kitIds), quantity: z.number().int().min(1).max(LIMITS.perOrder) }))
  .min(1, 'Votre panier est vide.')
  .max(KITS.length);

export const orderSchema = z.object({
  lines: linesSchema,
  name: line.min(3, 'Indiquez votre nom et votre prénom.').max(80),
  phone: line.max(30).transform((value, context) => {
    const phone = parsePhone(value);
    if (phone) return phone;
    context.addIssue({ code: 'custom', message: 'Indiquez un numéro tunisien à 8 chiffres.' });
    return z.NEVER;
  }),
  email: z.union([z.literal(''), z.email('Cette adresse e-mail est incomplète.').max(120)]).default(''),
  governorate: z.enum(GOVERNORATES, 'Choisissez votre gouvernorat.'),
  city: line.min(2, 'Indiquez votre ville ou délégation.').max(60),
  address: line.min(6, 'Indiquez la rue et un point de repère pour le livreur.').max(200),
  note: line.max(300).default(''),
  payment: z.enum(['livraison', 'carte']),
}) satisfies z.ZodType<unknown, OrderInput>;

/** Server-side prices: nothing sent by the browser is trusted. */
export function quote(lines: CartLine[]) {
  const { price, shipping, freeShippingFrom } = getPrices();
  const stock = getStock();
  const merged = new Map<KitId, number>();
  for (const { kit, quantity } of lines) merged.set(kit, (merged.get(kit) ?? 0) + quantity);
  const priced = [...merged].map(([kit, quantity]) => {
    const left = stock.find((s) => s.kit === kit);
    const units = left?.active ? left.units : 0;
    if (units < quantity) {
      const name = getKit(kit).name;
      throw new AppError(
        units ? `Il ne reste que ${units} coffret${units > 1 ? 's' : ''} ${name}.` : `Le coffret ${name} est épuisé.`,
        409,
        'lines',
      );
    }
    return { kit, quantity, unitPrice: price };
  });
  const subtotal = priced.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0);
  const fee = subtotal >= freeShippingFrom ? 0 : shipping;
  return { lines: priced, subtotal, shipping: fee, total: subtotal + fee };
}

/* ------------------------------------------------------------------ rows */

interface OrderRow {
  id: number;
  ref: string;
  token: string;
  created_at: string;
  status: OrderStatus;
  payment: PaymentMethod;
  payment_status: OrderView['paymentStatus'];
  payment_ref: string | null;
  payment_url: string;
  name: string;
  phone: string;
  email: string;
  governorate: string;
  city: string;
  address: string;
  note: string;
  subtotal: number;
  shipping: number;
  total: number;
  carrier: string;
  tracking: string;
  admin_note: string;
}

const linesOf = (id: number) =>
  database()
    .prepare('SELECT kit, quantity, unit_price AS unitPrice FROM order_lines WHERE order_id = ?')
    .all(id) as OrderView['lines'];

function toView(row: OrderRow): OrderView {
  return {
    ref: row.ref,
    createdAt: row.created_at,
    status: row.status,
    payment: row.payment,
    paymentStatus: row.payment_status,
    payUrl: (row.status === 'attente_paiement' && row.payment_url) || null,
    lines: linesOf(row.id),
    subtotal: row.subtotal,
    shipping: row.shipping,
    total: row.total,
    name: row.name,
    phone: row.phone,
    governorate: row.governorate,
    city: row.city,
    address: row.address,
    carrier: row.carrier,
    tracking: row.tracking,
  };
}

const byRef = (ref: string) => database().prepare('SELECT * FROM orders WHERE ref = ?').get(ref) as OrderRow | undefined;

function log(orderId: number, text: string) {
  database().prepare('INSERT INTO order_events (order_id, at, text) VALUES (?, ?, ?)').run(orderId, now(), text);
}

function moveStock(orderId: number, direction: 1 | -1) {
  const update = database().prepare('UPDATE kits SET stock = MAX(0, stock + ?) WHERE id = ?');
  for (const { kit, quantity } of linesOf(orderId)) update.run(direction * quantity, kit);
}

/* ---------------------------------------------------------------- customer */

export interface Placed {
  ref: string;
  token: string;
  payUrl: string | null;
}

export async function placeOrder(input: z.output<typeof orderSchema>): Promise<Placed> {
  const db = database();
  const card = input.payment === 'carte';
  const { ref, token, total, id } = db.transaction(() => {
    const priced = quote(input.lines);
    let ref = '';
    do ref = String(randomInt(100_000, 1_000_000));
    while (byRef(ref));
    const token = randomBytes(18).toString('base64url');
    const id = Number(
      db
        .prepare(
          `INSERT INTO orders (ref, token, created_at, status, payment, payment_status, name, phone, email, governorate,
                               city, address, note, subtotal, shipping, total)
           VALUES (:ref, :token, :at, :status, :payment, :paymentStatus, :name, :phone, :email, :governorate,
                   :city, :address, :note, :subtotal, :shipping, :total)`,
        )
        .run({
          ref,
          token,
          at: now(),
          status: card ? 'attente_paiement' : 'a_confirmer',
          payment: input.payment,
          paymentStatus: card ? 'en_attente' : 'a_encaisser',
          name: input.name,
          phone: input.phone,
          email: input.email,
          governorate: input.governorate,
          city: input.city,
          address: input.address,
          note: input.note,
          subtotal: priced.subtotal,
          shipping: priced.shipping,
          total: priced.total,
        }).lastInsertRowid,
    );
    const add = db.prepare('INSERT INTO order_lines (order_id, kit, quantity, unit_price) VALUES (?, ?, ?, ?)');
    for (const l of priced.lines) add.run(id, l.kit, l.quantity, l.unitPrice);
    moveStock(id, -1);
    log(id, card ? 'Commande passée, paiement par carte en attente' : 'Commande passée, à payer à la livraison');
    return { ref, token, total: priced.total, id };
  })();

  let payUrl: string | null = null;
  if (card) {
    try {
      const started = await startPayment({ orderRef: ref, token, amount: total, name: input.name, phone: input.phone, email: input.email });
      db.prepare('UPDATE orders SET payment_ref = ?, payment_url = ? WHERE id = ?').run(started.paymentRef, started.url, id);
      payUrl = started.url;
    } catch (error) {
      setStatus(ref, 'annulee', 'Paiement par carte impossible à démarrer');
      throw error;
    }
  } else {
    notify(ref);
  }
  return { ref, token, payUrl };
}

export function viewOrder(ref: string, token: string): OrderView | null {
  const row = byRef(ref);
  return row && sameText(row.token, token) ? toView(row) : null;
}

/** Lets a customer find an order again with its number and phone. */
export function findOrder(ref: string, phone: string): { ref: string; token: string } {
  const row = byRef(ref.replace(/\D/g, ''));
  if (!row || row.phone !== parsePhone(phone)) {
    throw new AppError('Aucune commande ne correspond à ce numéro et à ce téléphone.', 404);
  }
  return { ref: row.ref, token: row.token };
}

function sameText(a: string, b: string): boolean {
  let different = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) different |= a.charCodeAt(i) ^ (b.charCodeAt(i % (b.length || 1)) || 0);
  return different === 0;
}

/** The customer gives up on the card: the parcel is paid on delivery instead. */
export function payOnDelivery(ref: string, token: string): OrderView {
  const row = byRef(ref);
  if (!row || !sameText(row.token, token)) throw new AppError('Commande introuvable.', 404);
  if (row.status !== 'attente_paiement') throw new AppError('Cette commande n’attend plus de paiement.', 409);
  database()
    .prepare(`UPDATE orders SET payment = 'livraison', payment_status = 'a_encaisser', status = 'a_confirmer' WHERE id = ?`)
    .run(row.id);
  log(row.id, 'Le client préfère payer à la livraison');
  notify(ref);
  return toView(byRef(ref)!);
}

/* ---------------------------------------------------------------- payments */

/** Asks Konnect for the state of a payment and records it. Safe to call several times. */
export async function settlePayment(paymentRef: string): Promise<void> {
  const row = database().prepare('SELECT * FROM orders WHERE payment_ref = ?').get(paymentRef) as OrderRow | undefined;
  if (!row || row.payment_status === 'payee') return;
  const state = await readPayment(paymentRef);
  if (!state.paid) return;
  if (state.amount !== row.total) {
    log(row.id, `Montant reçu différent du total : ${state.amount} millimes. À vérifier dans Konnect.`);
    return;
  }
  const fresh = database()
    .prepare(
      `UPDATE orders SET payment_status = 'payee', payment = 'carte',
              status = CASE WHEN status IN ('attente_paiement', 'annulee', 'a_confirmer') THEN 'confirmee' ELSE status END
        WHERE id = ? AND payment_status <> 'payee'`,
    )
    .run(row.id);
  if (!fresh.changes) return;
  if (row.status === 'annulee') {
    moveStock(row.id, -1);
    log(row.id, 'Paiement reçu après l’annulation : commande rouverte');
  } else {
    log(row.id, 'Paiement par carte reçu');
  }
  notify(row.ref);
}

/** Refreshes one order that is waiting for a card payment. */
export async function refreshPayment(ref: string): Promise<void> {
  const row = byRef(ref);
  if (row?.status === 'attente_paiement' && row.payment_ref) await settlePayment(row.payment_ref).catch(() => {});
}

/** Drops card orders that were never paid and puts the kits back on sale. */
export async function dropUnpaid(): Promise<void> {
  const limit = new Date(Date.now() - (PAYMENT_MINUTES + 15) * 60_000).toISOString();
  const rows = database()
    .prepare(`SELECT * FROM orders WHERE status = 'attente_paiement' AND created_at < ?`)
    .all(limit) as OrderRow[];
  for (const row of rows) {
    if (row.payment_ref) {
      try {
        await settlePayment(row.payment_ref);
      } catch {
        continue; // Konnect doesn't answer: try again later rather than cancel a paid order
      }
    }
    if (byRef(row.ref)?.status === 'attente_paiement') {
      database().prepare(`UPDATE orders SET payment_status = 'echouee' WHERE id = ?`).run(row.id);
      setStatus(row.ref, 'annulee', 'Paiement jamais reçu, commande annulée');
    }
  }
}

/* ------------------------------------------------------------------- admin */

/** What the owner can do next with an order. */
export const NEXT: Record<OrderStatus, OrderStatus[]> = {
  attente_paiement: ['confirmee', 'annulee'],
  a_confirmer: ['confirmee', 'annulee'],
  confirmee: ['expediee', 'annulee'],
  expediee: ['livree', 'refusee'],
  livree: [],
  refusee: [],
  annulee: [],
};

const DONE: Partial<Record<OrderStatus, string>> = {
  confirmee: 'Commande confirmée',
  expediee: 'Colis remis au livreur',
  livree: 'Colis livré',
  refusee: 'Colis refusé, remis en stock',
  annulee: 'Commande annulée',
};

export function setStatus(ref: string, status: OrderStatus, reason?: string) {
  const db = database();
  db.transaction(() => {
    const row = byRef(ref);
    if (!row) throw new AppError('Commande introuvable.', 404);
    if (!NEXT[row.status].includes(status)) throw new AppError('Ce changement n’est pas possible depuis l’état actuel.', 409);
    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, row.id);
    if (status === 'annulee' || status === 'refusee') moveStock(row.id, 1);
    if (status === 'livree' && row.payment === 'livraison') {
      db.prepare(`UPDATE orders SET payment_status = 'payee' WHERE id = ?`).run(row.id);
    }
    log(row.id, reason ?? DONE[status] ?? status);
  })();
}

export const orderPatch = z.object({
  status: z.enum(['confirmee', 'expediee', 'livree', 'refusee', 'annulee']).optional(),
  carrier: line.max(60).optional(),
  tracking: line.max(80).optional(),
  adminNote: line.max(1000).optional(),
  refunded: z.literal(true).optional(),
});

export function updateOrder(ref: string, patch: z.output<typeof orderPatch>): AdminOrder {
  const row = byRef(ref);
  if (!row) throw new AppError('Commande introuvable.', 404);
  database()
    .prepare('UPDATE orders SET carrier = ?, tracking = ?, admin_note = ? WHERE id = ?')
    .run(patch.carrier ?? row.carrier, patch.tracking ?? row.tracking, patch.adminNote ?? row.admin_note, row.id);
  if (patch.status) setStatus(ref, patch.status);
  if (patch.refunded) {
    if (row.payment_status !== 'payee') throw new AppError('Rien n’a été encaissé pour cette commande.', 409);
    database().prepare(`UPDATE orders SET payment_status = 'remboursee' WHERE id = ?`).run(row.id);
    log(row.id, 'Client remboursé');
  }
  return adminOrder(ref);
}

export function adminOrder(ref: string): AdminOrder {
  const row = byRef(ref);
  if (!row) throw new AppError('Commande introuvable.', 404);
  const events = database().prepare('SELECT at, text FROM order_events WHERE order_id = ? ORDER BY id').all(row.id);
  const { refusals } = database()
    .prepare(`SELECT COUNT(*) AS refusals FROM orders WHERE phone = ? AND status = 'refusee' AND id <> ?`)
    .get(row.phone, row.id) as { refusals: number };
  return {
    ...toView(row),
    token: row.token,
    email: row.email,
    note: row.note,
    adminNote: row.admin_note,
    events: events as AdminOrder['events'],
    refusals,
  };
}

export function listOrders(filter: { status?: string; search?: string }): AdminOrder[] {
  const search = (filter.search ?? '').trim();
  const rows = database()
    .prepare(
      `SELECT ref FROM orders
        WHERE (:status = '' OR status = :status)
          AND (:search = '' OR ref LIKE :search || '%' OR phone LIKE '%' || :digits || '%' AND :digits <> '' OR name LIKE '%' || :search || '%')
        ORDER BY id DESC LIMIT 500`,
    )
    .all({ status: filter.status ?? '', search, digits: search.replace(/\D/g, '') }) as { ref: string }[];
  return rows.map(({ ref }) => adminOrder(ref));
}
