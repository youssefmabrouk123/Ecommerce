'use client';

import Link from 'next/link';
import { useState } from 'react';
import { TextArea, TextField } from '@/components/site/Field';
import { money, plural, showDayTime, showPhone } from '@/config/format';
import { BRAND } from '@/config/shop';
import { getKit } from '@/engine/kits';
import { useAdmin } from '@/lib/admin';
import { api, messageOf } from '@/lib/api';
import { PAYMENT } from '@/shared/status';
import type { AdminOrder, OrderStatus } from '@/shared/types';
import { Badge } from './Orders';
import s from './Admin.module.css';

/** The next moves for each state: the first one is the usual one. */
const MOVES: Record<OrderStatus, [OrderStatus, string][]> = {
  attente_paiement: [
    ['confirmee', 'Confirmer malgré tout'],
    ['annulee', 'Annuler'],
  ],
  a_confirmer: [
    ['confirmee', 'Le client a confirmé'],
    ['annulee', 'Annuler'],
  ],
  confirmee: [
    ['expediee', 'Remis au livreur'],
    ['annulee', 'Annuler'],
  ],
  expediee: [
    ['livree', 'Livré et encaissé'],
    ['refusee', 'Colis refusé'],
  ],
  livree: [],
  refusee: [],
  annulee: [],
};
const FINAL: OrderStatus[] = ['annulee', 'refusee', 'livree'];

export function Order({ reference }: { reference: string }) {
  const { data, problem } = useAdmin<AdminOrder>(`/api/admin/orders/${encodeURIComponent(reference)}`);
  if (problem) return <p className={`error ${s.page}`}>{problem}</p>;
  if (!data) return <p className={s.page}>Chargement…</p>;
  return <Sheet key={data.ref} initial={data} />;
}

function Sheet({ initial }: { initial: AdminOrder }) {
  const [order, setOrder] = useState(initial);
  const [carrier, setCarrier] = useState(order.carrier);
  const [tracking, setTracking] = useState(order.tracking);
  const [note, setNote] = useState(order.adminNote);
  const [sure, setSure] = useState<OrderStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const send = async (patch: object) => {
    setBusy(true);
    setProblem('');
    setSure(null);
    try {
      setOrder(await api<AdminOrder>(`/api/admin/orders/${order.ref}`, { method: 'PATCH', body: { carrier, tracking, adminNote: note, ...patch } }));
    } catch (error) {
      setProblem(messageOf(error));
    } finally {
      setBusy(false);
    }
  };
  const content = order.lines.map((l) => `${l.quantity} coffret${l.quantity > 1 ? 's' : ''} ${getKit(l.kit).name}`).join(' et ');
  const message =
    order.payment === 'carte' && order.paymentStatus === 'payee'
      ? `Bonjour ${order.name}, ici ${BRAND.name}. Nous avons bien reçu votre paiement pour ${content}. Livraison à cette adresse : ${order.address}, ${order.city}. C’est bien ça ?`
      : `Bonjour ${order.name}, ici ${BRAND.name}. Vous avez commandé ${content}, ${money(order.total)} à payer à la livraison. Adresse : ${order.address}, ${order.city}. Vous confirmez ?`;
  const moves = MOVES[order.status].map(([status, text]): [OrderStatus, string] => [
    status,
    status === 'livree' && order.payment === 'carte' ? 'Livré' : text,
  ]);
  const shipping = order.status === 'confirmee' || order.status === 'expediee';

  return (
    <div className={s.page}>
      <Link href="/gestion/commandes" className="link">
        Toutes les commandes
      </Link>
      <div className={s.head}>
        <h1>Commande {order.ref}</h1>
        <Badge status={order.status} />
      </div>

      <div className={s.columns}>
        <div className={s.stack}>
          {order.refusals > 0 && (
            <p className={s.warning}>
              Ce numéro a déjà refusé {plural(order.refusals, 'colis', 'colis')}. Appelez avant d’expédier, ou demandez un paiement par carte.
            </p>
          )}
          <section className={s.stack}>
            <h2>{order.name}</h2>
            <p>
              {order.address}
              <br />
              {order.city}, {order.governorate}
            </p>
            {order.note && <p className="notice">« {order.note} »</p>}
            <div className="row">
              <a className="btn tight" href={`https://wa.me/216${order.phone}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">
                Écrire sur WhatsApp
              </a>
              <a className="btn line tight" href={`tel:+216${order.phone}`}>
                Appeler le {showPhone(order.phone)}
              </a>
            </div>
            {order.email && <p className="small">{order.email}</p>}
          </section>

          {shipping && (
            <section className={s.pair}>
              <TextField id="carrier" label="Transporteur" value={carrier} onChange={(e) => setCarrier(e.target.value)} />
              <TextField id="tracking" label="Numéro de suivi" value={tracking} onChange={(e) => setTracking(e.target.value)} />
            </section>
          )}

          {moves.length > 0 && (
            <section className={s.stack}>
              <div className="row">
                {moves.map(([status, text], i) => (
                  <button
                    key={status}
                    type="button"
                    className={i === 0 ? 'btn' : 'btn line'}
                    disabled={busy}
                    onClick={() => (FINAL.includes(status) ? setSure(status) : void send({ status }))}
                  >
                    {text}
                  </button>
                ))}
              </div>
              {sure && (
                <div className={s.sure} role="alert">
                  <p>
                    {sure === 'livree'
                      ? 'La commande sera close. On ne peut pas revenir en arrière.'
                      : 'Les coffrets reviennent en stock. On ne peut pas revenir en arrière.'}
                  </p>
                  <div className="row">
                    <button type="button" className="btn tight" disabled={busy} onClick={() => void send({ status: sure })}>
                      {moves.find(([status]) => status === sure)?.[1]}
                    </button>
                    <button type="button" className="btn line tight" onClick={() => setSure(null)}>
                      Laisser comme ça
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}
          {order.payment === 'carte' && order.paymentStatus === 'payee' && (order.status === 'annulee' || order.status === 'refusee') && (
            <p className="notice">
              Le client a payé par carte. Remboursez-le dans Konnect, puis{' '}
              <button type="button" className="link" disabled={busy} onClick={() => void send({ refunded: true })}>
                notez le remboursement ici
              </button>
              .
            </p>
          )}
          {problem && (
            <p className="error" role="alert">
              {problem}
            </p>
          )}
          <section className={s.stack}>
            <TextArea id="note" label="Note interne" hint="Le client ne la voit pas." value={note} onChange={(e) => setNote(e.target.value)} />
            <div>
              <button
                type="button"
                className="btn line tight"
                disabled={busy || (note === order.adminNote && carrier === order.carrier && tracking === order.tracking)}
                onClick={() => void send({})}
              >
                Enregistrer
              </button>
            </div>
          </section>
        </div>

        <aside className={s.stack}>
          <table className={s.table}>
            <tbody>
              {order.lines.map((l) => (
                <tr key={l.kit}>
                  <td>
                    {l.quantity} × {getKit(l.kit).name}
                  </td>
                  <td>{money(l.quantity * l.unitPrice)}</td>
                </tr>
              ))}
              <tr>
                <td>Livraison</td>
                <td>{order.shipping ? money(order.shipping) : 'Offerte'}</td>
              </tr>
              <tr>
                <th>Total</th>
                <th>{money(order.total)}</th>
              </tr>
            </tbody>
          </table>
          <p>
            <strong>{PAYMENT[order.paymentStatus]}</strong>
          </p>
          <ol className={s.events}>
            {order.events.map((event, i) => (
              <li key={i}>
                <time>{showDayTime(event.at)}</time>
                {event.text}
              </li>
            ))}
          </ol>
          <Link href={`/commande/${order.ref}?t=${order.token}`} className="link">
            Voir la page du client
          </Link>
        </aside>
      </div>
    </div>
  );
}
