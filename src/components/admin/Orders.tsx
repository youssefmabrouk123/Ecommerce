'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useDeferredValue, useState } from 'react';
import { money, showDayTime, showPhone } from '@/config/format';
import { getKit } from '@/engine/kits';
import { useAdmin } from '@/lib/admin';
import { PAYMENT, STATUS } from '@/shared/status';
import type { AdminOrder, OrderStatus } from '@/shared/types';
import s from './Admin.module.css';

const FILTERS: (OrderStatus | '')[] = ['', 'a_confirmer', 'confirmee', 'expediee', 'livree', 'refusee', 'annulee', 'attente_paiement'];

export function Orders() {
  return (
    <Suspense>
      <List />
    </Suspense>
  );
}

function List() {
  const router = useRouter();
  const asked = useSearchParams().get('etat') ?? '';
  const status = FILTERS.includes(asked as OrderStatus) ? asked : '';
  const [search, setSearch] = useState('');
  const query = new URLSearchParams({ status, search: useDeferredValue(search) }).toString();
  const { data, problem } = useAdmin<AdminOrder[]>(`/api/admin/orders?${query}`);

  return (
    <div className={s.page}>
      <div className={s.head}>
        <h1>Commandes</h1>
        <a className="btn line tight" href={`/api/admin/orders?${query}&format=csv`}>
          Télécharger en CSV
        </a>
      </div>
      <div className={s.filters}>
        <select
          className="input"
          aria-label="État des commandes"
          value={status}
          onChange={(e) => router.replace(e.target.value ? `/gestion/commandes?etat=${e.target.value}` : '/gestion/commandes')}
        >
          {FILTERS.map((f) => (
            <option key={f} value={f}>
              {f ? STATUS[f] : 'Toutes les commandes'}
            </option>
          ))}
        </select>
        <input
          className="input"
          type="search"
          aria-label="Chercher une commande"
          placeholder="Numéro, nom ou téléphone"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {problem && <p className="error">{problem}</p>}
      {data?.length === 0 && (
        <p className="notice">{search || status ? 'Aucune commande ne correspond.' : 'Aucune commande pour le moment. La première s’affichera ici.'}</p>
      )}
      <ul className={s.orders}>
        {data?.map((order) => (
          <li key={order.ref}>
            <Link href={`/gestion/commandes/${order.ref}`}>
              <span className={s.who}>
                <strong>{order.name}</strong>
                <span>
                  {order.city}, {order.governorate}
                </span>
              </span>
              <span className={s.what}>
                <span>{order.lines.map((l) => `${l.quantity} × ${getKit(l.kit).name}`).join(', ')}</span>
                <span>{showPhone(order.phone)}</span>
              </span>
              <span className={s.sum}>
                <strong>{money(order.total)}</strong>
                <span>{order.payment === 'carte' ? PAYMENT[order.paymentStatus] : 'À la livraison'}</span>
              </span>
              <span className={s.state}>
                <Badge status={order.status} />
                <span>
                  n° {order.ref}, {showDayTime(order.createdAt)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Badge({ status }: { status: OrderStatus }) {
  return (
    <b className={s.badge} data-status={status}>
      {STATUS[status]}
    </b>
  );
}
