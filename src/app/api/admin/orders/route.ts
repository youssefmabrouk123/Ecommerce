import { money } from '@/config/format';
import { getKit } from '@/engine/kits';
import { csv, route } from '@/server/http';
import { listOrders } from '@/server/orders';
import { requireAdmin } from '@/server/session';

export const dynamic = 'force-dynamic';

/** Orders as JSON, or as a file for the courier with ?format=csv */
export const GET = route(async (request: Request) => {
  await requireAdmin();
  const query = new URL(request.url).searchParams;
  const orders = listOrders({ status: query.get('status') ?? '', search: query.get('search') ?? '' });
  if (query.get('format') !== 'csv') return Response.json(orders);
  return csv(
    'commandes.csv',
    ['Commande', 'Date', 'Nom', 'Téléphone', 'Gouvernorat', 'Ville', 'Adresse', 'Contenu', 'À encaisser (DT)', 'Remarque', 'État'],
    orders.map((o) => [
      o.ref,
      o.createdAt.slice(0, 10),
      o.name,
      o.phone,
      o.governorate,
      o.city,
      o.address,
      o.lines.map((l) => `${l.quantity} x ${getKit(l.kit).name}`).join(' + '),
      o.paymentStatus === 'a_encaisser' ? money(o.total).replace(/\s?DT/, '').replace(/\s/g, '') : '0',
      o.note,
      o.status,
    ]),
  );
});
