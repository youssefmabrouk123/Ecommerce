'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { money, plural, showDay, showPhone } from '@/config/format';
import { DELIVERY_DAYS } from '@/config/shop';
import { getKit } from '@/engine/kits';
import { api, messageOf } from '@/lib/api';
import type { OrderStatus, OrderView, Seller } from '@/shared/types';
import { Totals } from './Totals';
import s from './Order.module.css';

const ROAD: [OrderStatus, string][] = [
  ['a_confirmer', 'Reçue'],
  ['confirmee', 'Confirmée'],
  ['expediee', 'En route'],
  ['livree', 'Livrée'],
];

const TITLES: Record<OrderStatus, string> = {
  attente_paiement: 'Paiement en attente',
  a_confirmer: 'Commande reçue, merci !',
  confirmee: 'Votre commande est confirmée',
  expediee: 'Votre colis est en route',
  livree: 'Bon montage !',
  refusee: 'Colis retourné',
  annulee: 'Commande annulée',
};

export function OrderPage({ initial, token, seller }: { initial: OrderView; token: string; seller: Seller }) {
  const [order, setOrder] = useState(initial);
  const [problem, setProblem] = useState('');
  const whatsapp = seller.whatsapp.replace(/\D/g, '');
  const waiting = order.status === 'attente_paiement';

  // Konnect can take a few seconds to report a payment
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => {
      api<OrderView>(`/api/orders/${order.ref}?t=${token}`).then(setOrder, () => {});
    }, 5000);
    return () => clearInterval(timer);
  }, [waiting, order.ref, token]);

  const text: Record<OrderStatus, string> = {
    attente_paiement: 'Nous n’avons pas encore reçu votre paiement. Cette page se met à jour toute seule.',
    a_confirmer: 'Nous vous contactons au numéro indiqué pour confirmer, puis nous préparons le colis. Gardez votre téléphone près de vous.',
    confirmee: `Nous préparons votre colis. Il arrive en ${DELIVERY_DAYS}.`,
    expediee: `Le livreur vous appellera avant de passer.${order.paymentStatus === 'a_encaisser' ? ` Préparez ${money(order.total)} en espèces.` : ''}`,
    livree: 'Ouvrez la boîte, prenez la carte et entrez votre code dans l’atelier.',
    refusee: 'Le colis nous est revenu. Si c’est une erreur, contactez-nous.',
    annulee: 'Cette commande ne sera pas envoyée. Si vous aviez payé en ligne, contactez-nous.',
  };
  const reached = ROAD.findIndex(([status]) => status === order.status);

  return (
    <section className={`wrap ${s.page}`}>
      <div className={s.main}>
        <p className={`num ${s.ref}`}>n° {order.ref}</p>
        <h1>{TITLES[order.status]}</h1>
        <p className={s.text}>{text[order.status]}</p>

        {reached >= 0 && (
          <ol className={s.road} aria-label="Avancement de la commande">
            {ROAD.map(([status, name], i) => (
              <li key={status} data-on={i <= reached} aria-current={i === reached ? 'step' : undefined}>
                {name}
              </li>
            ))}
          </ol>
        )}
        {order.status === 'expediee' && order.carrier && (
          <p className="notice">
            Transporteur : {order.carrier}
            {order.tracking && `, suivi ${order.tracking}`}
          </p>
        )}

        <div className="row">
          {order.status === 'a_confirmer' && whatsapp && (
            <a
              className="btn"
              href={`https://wa.me/216${whatsapp}?text=${encodeURIComponent(`Bonjour, je confirme ma commande ${order.ref}, au nom de ${order.name}.`)}`}
            >
              Confirmer tout de suite sur WhatsApp
            </a>
          )}
          {order.status === 'livree' && (
            <Link className="btn" href="/atelier">
              Entrer mon code
            </Link>
          )}
          {waiting && order.payUrl && (
            <a className="btn" href={order.payUrl}>
              Payer par carte
            </a>
          )}
          {waiting && (
            <button
              type="button"
              className="btn line"
              onClick={() =>
                api<OrderView>(`/api/orders/${order.ref}`, { method: 'PATCH', body: { token, payment: 'livraison' } }).then(setOrder, (e) =>
                  setProblem(messageOf(e)),
                )
              }
            >
              Payer plutôt à la livraison
            </button>
          )}
        </div>
        {problem && (
          <p className="error" role="alert">
            {problem}
          </p>
        )}
        <p className="small quiet">Gardez cette page dans vos favoris, ou retrouvez-la avec le numéro de commande et votre téléphone.</p>
      </div>

      <aside className={s.summary}>
        <ul>
          {order.lines.map((l) => (
            <li key={l.kit}>
              {l.quantity} × Coffret {getKit(l.kit).name}
            </li>
          ))}
        </ul>
        <Totals
          subtotal={order.subtotal}
          shipping={order.shipping}
          total={order.total}
          label={plural(order.lines.reduce((n, l) => n + l.quantity, 0), 'coffret')}
        />
        <p>
          {order.paymentStatus === 'payee'
            ? 'Payé.'
            : order.paymentStatus === 'remboursee'
              ? 'Remboursé.'
              : order.payment === 'carte'
                ? 'Paiement en ligne.'
                : 'À payer en espèces à la livraison.'}
        </p>
        <p>
          {order.name}
          <br />
          {order.address}
          <br />
          {order.city}, {order.governorate}
          <br />
          {showPhone(order.phone)}
        </p>
        <p className="small quiet">Commande du {showDay(order.createdAt)}</p>
      </aside>
    </section>
  );
}
