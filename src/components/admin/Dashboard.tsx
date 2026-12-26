'use client';

import Link from 'next/link';
import { Strip } from '@/components/site/KitPicker';
import { money, plural } from '@/config/format';
import { getKit } from '@/engine/kits';
import { useAdmin } from '@/lib/admin';
import type { AdminSummary } from '@/shared/types';
import s from './Admin.module.css';

export function Dashboard() {
  const { data, problem } = useAdmin<AdminSummary>('/api/admin/summary');
  if (problem) return <p className={`error ${s.page}`}>{problem}</p>;
  if (!data) return <p className={s.page}>Chargement…</p>;
  const { counts } = data;
  const work = [
    ['a_confirmer', counts.a_confirmer, 'à confirmer par téléphone'],
    ['confirmee', counts.confirmee, 'à préparer et à expédier'],
    ['expediee', counts.expediee, 'chez le livreur'],
  ] as const;
  return (
    <div className={s.page}>
      <h1>Aujourd’hui</h1>
      <ul className={s.work}>
        {work.map(([status, n, text]) => (
          <li key={status}>
            <Link href={`/gestion/commandes?etat=${status}`} data-idle={n === 0}>
              <span className="num">{n}</span>
              {text}
            </Link>
          </li>
        ))}
      </ul>
      {data.todo.length > 0 && (
        <section>
          <h2>À régler</h2>
          <ul className={s.todo}>
            {data.todo.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2>Depuis l’ouverture</h2>
        <dl className={s.facts}>
          <div>
            <dt>Commandes confirmées</dt>
            <dd>{money(data.revenue)}</dd>
          </div>
          <div>
            <dt>Coffrets vendus</dt>
            <dd>{data.sold.toLocaleString('fr-FR')}</dd>
          </div>
          <div>
            <dt>Colis refusés</dt>
            <dd>{data.refusalRate === null ? 'Pas assez de livraisons pour le dire' : `${Math.round(data.refusalRate * 100)} %`}</dd>
          </div>
          <div>
            <dt>Codes activés</dt>
            <dd>{data.codes.used.toLocaleString('fr-FR')}</dd>
          </div>
        </dl>
      </section>
      <section>
        <h2>Coffrets</h2>
        <table className={s.table}>
          <thead>
            <tr>
              <th>Coffret</th>
              <th>En stock</th>
              <th>Codes libres</th>
            </tr>
          </thead>
          <tbody>
            {data.stock.map(({ kit, units, active }) => (
              <tr key={kit}>
                <td>
                  <span className={s.kit}>
                    <Strip kit={getKit(kit)} /> {getKit(kit).name}
                  </span>
                </td>
                <td>{active ? units : 'Retiré de la vente'}</td>
                <td>{data.codes.free[kit]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.stock.some(({ kit, units, active }) => active && units > data.codes.free[kit]) && (
          <p className="notice small">
            {`Il manque des codes pour ${data.stock
              .filter(({ kit, units, active }) => active && units > data.codes.free[kit])
              .map(({ kit, units }) => `${plural(units - data.codes.free[kit], 'boîte')} ${getKit(kit).name}`)
              .join(', ')}. `}
            <Link href="/gestion/codes" className="link">
              Créer un lot
            </Link>
          </p>
        )}
      </section>
    </div>
  );
}
