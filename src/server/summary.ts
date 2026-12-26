import { KITS, type KitId } from '@/engine/kits';
import type { AdminSummary, OrderStatus } from '@/shared/types';
import { database } from './db';
import { cardPaymentReady, siteUrl } from './konnect';
import { getSeller, getStock } from './settings';

const NONE: Record<OrderStatus, number> = {
  attente_paiement: 0, a_confirmer: 0, confirmee: 0, expediee: 0, livree: 0, refusee: 0, annulee: 0,
};

export function getSummary(): AdminSummary {
  const db = database();
  const counts = { ...NONE };
  for (const row of db.prepare('SELECT status, COUNT(*) AS n FROM orders GROUP BY status').all() as { status: OrderStatus; n: number }[]) {
    counts[row.status] = row.n;
  }
  const { revenue } = db
    .prepare(`SELECT COALESCE(SUM(total), 0) AS revenue FROM orders WHERE status IN ('confirmee', 'expediee', 'livree')`)
    .get() as { revenue: number };
  const { sold } = db
    .prepare(
      `SELECT COALESCE(SUM(l.quantity), 0) AS sold FROM order_lines l JOIN orders o ON o.id = l.order_id
        WHERE o.status IN ('confirmee', 'expediee', 'livree')`,
    )
    .get() as { sold: number };
  const free = Object.fromEntries(KITS.map((k) => [k.id, 0])) as Record<KitId, number>;
  for (const row of db
    .prepare(`SELECT b.kit, COUNT(*) AS n FROM codes c JOIN batches b ON b.id = c.batch_id WHERE c.status = 'neuf' GROUP BY b.kit`)
    .all() as { kit: KitId; n: number }[]) {
    free[row.kit] = row.n;
  }
  const { used } = db.prepare(`SELECT COUNT(*) AS used FROM codes WHERE status = 'active'`).get() as { used: number };
  const finished = counts.livree + counts.refusee;
  const stock = getStock();

  const seller = getSeller();
  const todo: string[] = [];
  if (!seller.legalName || !seller.taxId || !seller.address) {
    todo.push('Renseignez votre identité de vendeur dans Réglages : la loi impose le nom, l’identifiant fiscal et l’adresse sur le site.');
  }
  if (!seller.phone && !seller.whatsapp) todo.push('Ajoutez un téléphone ou un WhatsApp dans Réglages : les clients doivent pouvoir vous joindre.');
  if (stock.every((s) => !s.active || s.units === 0)) todo.push('Entrez votre stock : tous les coffrets sont affichés comme épuisés.');
  if (Object.values(free).every((n) => n === 0) && used === 0) todo.push('Créez un premier lot de codes à imprimer pour vos boîtes.');
  if (!cardPaymentReady()) todo.push('Paiement par carte désactivé : ajoutez vos clés Konnect sur le serveur pour l’ouvrir.');
  if (!siteUrl().startsWith('https://')) todo.push('SITE_URL n’est pas une adresse https : les QR codes et les paiements en ont besoin.');

  return {
    counts,
    revenue,
    sold,
    refusalRate: finished >= 5 ? counts.refusee / finished : null,
    stock,
    codes: { free, used },
    todo,
  };
}
