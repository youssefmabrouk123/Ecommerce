'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { KitCard } from '@/components/atelier/KitCard';
import { useAdmin } from '@/lib/admin';
import { qrOf } from '@/lib/qr';
import type { CodeRow } from '@/shared/types';
import s from './Cards.module.css';

const PER_SHEET = 10;

/** Business cards on A4 sheets, ready to print and cut. */
export function Cards({ batch }: { batch: number }) {
  const { data, problem } = useAdmin<{ codes: CodeRow[]; site: string }>(`/api/admin/codes?batch=${batch}`);
  const sheets = useMemo(() => {
    const cards = (data?.codes ?? []).map((row) => ({ ...row, qr: qrOf(`${data!.site}/atelier?code=${row.code}`) }));
    return Array.from({ length: Math.ceil(cards.length / PER_SHEET) }, (_, i) => cards.slice(i * PER_SHEET, (i + 1) * PER_SHEET));
  }, [data]);
  if (problem) return <p className="error">{problem}</p>;
  if (!data) return <p>Chargement…</p>;
  const address = `${data.site.replace(/^https?:\/\//, '')}/atelier`;
  return (
    <div className={s.page}>
      <div className={s.head}>
        <Link href="/gestion/codes" className="link">
          Tous les lots
        </Link>
        <h1>{data.codes.length} cartes</h1>
        <p>
          Dix cartes par feuille A4, au format 85 × 54 mm. Imprimez à 100 %, sans marge ajoutée, avec les couleurs d’arrière-plan. Scannez une carte
          avant de couper le reste.
        </p>
        <button type="button" className="btn" onClick={() => window.print()} disabled={data.codes.length === 0}>
          Imprimer
        </button>
      </div>
      {sheets.map((cards, i) => (
        <div key={i} className={s.sheet}>
          {cards.map((card) => (
            <div key={card.code} className={s.cell}>
              <KitCard kit={card.kit} code={card.code} address={address} qr={card.qr} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
