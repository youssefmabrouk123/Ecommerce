'use client';

import Link from 'next/link';
import { useDeferredValue, useState, type FormEvent } from 'react';
import { KitPicker, Strip } from '@/components/site/KitPicker';
import { TextField } from '@/components/site/Field';
import { showDay, showDayTime } from '@/config/format';
import { SECTIONS } from '@/engine/guide';
import { getKit, type KitId } from '@/engine/kits';
import { useAdmin } from '@/lib/admin';
import { api, messageOf } from '@/lib/api';
import { showCode } from '@/shared/code';
import type { Batch, CodeRow } from '@/shared/types';
import s from './Admin.module.css';

interface Answer {
  batches: Batch[];
  codes: CodeRow[];
}

export function Codes() {
  const [search, setSearch] = useState('');
  const wanted = useDeferredValue(search.trim());
  const { data, problem, reload } = useAdmin<Answer>(`/api/admin/codes?${new URLSearchParams({ search: wanted })}`);
  const [created, setCreated] = useState<number | null>(null);

  return (
    <div className={s.page}>
      <h1>Codes</h1>
      <p>Un code par boîte. Créez un lot, imprimez les cartes, glissez-en une dans chaque coffret de la même couleur.</p>
      <div className={s.columns}>
        <div className={s.stack}>
          <NewBatch
            onCreated={(id) => {
              setCreated(id);
              reload();
            }}
          />
        </div>
        <div className={s.stack}>
          <h2>Lots</h2>
          {problem && <p className="error">{problem}</p>}
          {data?.batches.length === 0 && <p className="notice">Aucun lot pour le moment.</p>}
          <ul className={s.batches}>
            {data?.batches.map((batch) => (
              <li key={batch.id} data-new={batch.id === created}>
                <span className={s.kit}>
                  <Strip kit={getKit(batch.kit)} />
                  <strong>{batch.label || `Lot ${batch.id}`}</strong>
                </span>
                <span className="small">
                  {batch.total} codes, {batch.used} {batch.used > 1 ? 'activés' : 'activé'}, créé le {showDay(batch.createdAt)}
                </span>
                <span className="row">
                  <Link href={`/gestion/cartes/${batch.id}`} className="btn tight">
                    Imprimer les cartes
                  </Link>
                  <a href={`/api/admin/codes?batch=${batch.id}&format=csv`} className="btn line tight">
                    CSV
                  </a>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <section className={s.stack}>
        <h2>Retrouver un code</h2>
        <input
          className="input"
          type="search"
          aria-label="Code à chercher"
          placeholder="Les premiers caractères du code"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {wanted.length >= 2 && data && (
          <ul className={s.batches}>
            {data.codes.slice(0, 20).map((row) => (
              <Found key={row.code} row={row} onChanged={reload} />
            ))}
            {data.codes.length === 0 && <li>Aucun code ne commence ainsi.</li>}
          </ul>
        )}
      </section>
    </div>
  );
}

function NewBatch({ onCreated }: { onCreated: (id: number) => void }) {
  const [kit, setKit] = useState<KitId>('pop');
  const [quantity, setQuantity] = useState('50');
  const [label, setLabel] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setProblem('');
    try {
      const { id } = await api<{ id: number }>('/api/admin/codes', { body: { kit, quantity: Number(quantity), label } });
      setLabel('');
      onCreated(id);
    } catch (error) {
      setProblem(messageOf(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className={s.stack} onSubmit={submit}>
      <h2>Nouveau lot</h2>
      <KitPicker value={kit} onChange={setKit} />
      <TextField
        id="quantity"
        label="Nombre de boîtes"
        type="number"
        min={1}
        max={1000}
        inputMode="numeric"
        required
        value={quantity}
        onChange={(e) => setQuantity(e.target.value)}
      />
      <TextField id="label" label="Nom du lot" hint="Pour vous y retrouver, par exemple « Arrivage de mars »." value={label} onChange={(e) => setLabel(e.target.value)} />
      {problem && (
        <p className="error" role="alert">
          {problem}
        </p>
      )}
      <div>
        <button type="submit" className="btn" disabled={busy}>
          {busy ? 'Création…' : 'Créer les codes'}
        </button>
      </div>
    </form>
  );
}

function Found({ row, onChanged }: { row: CodeRow; onChanged: () => void }) {
  const [problem, setProblem] = useState('');
  const blocked = row.status === 'bloque';
  const state = blocked
    ? 'Bloqué'
    : row.status === 'neuf'
      ? 'Jamais utilisé'
      : `Activé le ${showDay(row.activatedAt!)}, ouvert ${row.opens} fois, vu ${showDayTime(row.lastSeenAt!)}`;
  return (
    <li>
      <span className={s.kit}>
        <Strip kit={getKit(row.kit)} />
        <strong className="num" style={{ fontSize: '1.6rem' }}>
          {showCode(row.code)}
        </strong>
      </span>
      <span className="small">
        {state}
        {row.doneSections !== null && `, ${row.doneSections} carrés montés sur ${SECTIONS}`}
      </span>
      <span>
        <button
          type="button"
          className="btn line tight"
          onClick={async () => {
            try {
              await api(`/api/admin/codes/${row.code}`, { method: 'PATCH', body: { blocked: !blocked } });
              onChanged();
            } catch (error) {
              setProblem(messageOf(error));
            }
          }}
        >
          {blocked ? 'Débloquer' : 'Bloquer'}
        </button>
      </span>
      {problem && <p className="error">{problem}</p>}
    </li>
  );
}
