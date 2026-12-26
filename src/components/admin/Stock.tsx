'use client';

import { useState } from 'react';
import { Strip } from '@/components/site/KitPicker';
import { getKit, type KitId } from '@/engine/kits';
import { useAdmin } from '@/lib/admin';
import { api, messageOf } from '@/lib/api';
import type { AdminSummary } from '@/shared/types';
import s from './Admin.module.css';

export function Stock() {
  const { data, problem } = useAdmin<AdminSummary>('/api/admin/summary');
  if (problem) return <p className={`error ${s.page}`}>{problem}</p>;
  if (!data) return <p className={s.page}>Chargement…</p>;
  return (
    <div className={s.page}>
      <h1>Stock</h1>
      <p>Une commande retire les coffrets du stock tout de suite. Une annulation ou un refus les y remet.</p>
      <ul className={s.stock}>
        {data.stock.map((row) => (
          <Row key={row.kit} {...row} />
        ))}
      </ul>
    </div>
  );
}

function Row({ kit, units, active }: { kit: KitId; units: number; active: boolean }) {
  const [count, setCount] = useState(String(units));
  const [onSale, setOnSale] = useState(active);
  const [saved, setSaved] = useState({ count: String(units), onSale: active });
  const [problem, setProblem] = useState('');
  const changed = count !== saved.count || onSale !== saved.onSale;
  const name = getKit(kit).name;
  return (
    <li>
      <span className={s.kit}>
        <Strip kit={getKit(kit)} />
        <strong>{name}</strong>
      </span>
      <label>
        <input type="checkbox" checked={onSale} onChange={(e) => setOnSale(e.target.checked)} />
        En vente
      </label>
      <input
        className="input"
        type="number"
        min={0}
        inputMode="numeric"
        aria-label={`Coffrets ${name} en stock`}
        value={count}
        onChange={(e) => setCount(e.target.value)}
      />
      <button
        type="button"
        className="btn tight"
        disabled={!changed || !/^\d+$/.test(count)}
        onClick={async () => {
          setProblem('');
          try {
            await api('/api/admin/stock', { method: 'PUT', body: { kit, units: Number(count), active: onSale } });
            setSaved({ count, onSale });
          } catch (error) {
            setProblem(messageOf(error));
          }
        }}
      >
        {changed ? 'Enregistrer' : 'Enregistré'}
      </button>
      {problem && <p className="error">{problem}</p>}
    </li>
  );
}
