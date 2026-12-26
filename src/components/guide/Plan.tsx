'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Pixels } from '@/components/studio/Pixels';
import { plural } from '@/config/format';
import { sectionName, SECTIONS } from '@/engine/guide';
import type { Kit } from '@/engine/kits';
import { messageOf } from '@/lib/api';
import { saveFile } from '@/lib/files';
import { planPdf } from '@/lib/pdf';
import s from './Plan.module.css';

interface Props {
  grid: Uint8Array;
  kit: Kit;
  done: number[];
  section: number;
  small?: boolean;
  onPick?: (section: number) => void;
  onClose?: () => void;
}

/** The whole picture, with its 25 sections. Small: only a map. */
export function Plan({ grid, kit, done, section, small = false, onPick, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  useEffect(() => {
    if (!small) dialog.current?.showModal();
  }, [small]);

  const sections = Array.from({ length: SECTIONS }, (_, i) => i);
  if (small) {
    return (
      <span className={s.mini} aria-hidden>
        <Pixels grid={grid} kit={kit} />
        <span className={s.cells}>
          {sections.map((i) => (
            <i key={i} data-done={done.includes(i)} data-here={i === section} />
          ))}
        </span>
      </span>
    );
  }

  return (
    <dialog ref={dialog} className={s.dialog} onClose={onClose} onClick={(e) => e.target === dialog.current && dialog.current?.close()}>
      <div className={s.body}>
        <div className={s.head}>
          <h2>Le plan</h2>
          <button type="button" className="btn line tight" onClick={() => dialog.current?.close()}>
            Fermer
          </button>
        </div>
        <p>
          {done.length ? `${plural(done.length, 'carré')} sur ${SECTIONS} ${done.length > 1 ? 'terminés' : 'terminé'}. ` : ''}
          Touchez un carré pour y aller.
        </p>
        <div className={s.map}>
          <span className="bricks">
            <Pixels grid={grid} kit={kit} />
          </span>
          <span className={s.cells}>
            {sections.map((i) => (
              <button
                key={i}
                type="button"
                data-done={done.includes(i)}
                data-here={i === section}
                aria-label={`Carré ${sectionName(i)}${done.includes(i) ? ', terminé' : ''}`}
                onClick={() => onPick?.(i)}
              >
                <span className="num">{sectionName(i)}</span>
              </button>
            ))}
          </span>
        </div>
        <div className="row">
          <button
            type="button"
            className="btn tight"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setProblem('');
              try {
                await saveFile(await planPdf(grid, kit), 'plan-de-montage.pdf');
              } catch (error) {
                setProblem(messageOf(error));
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? 'Préparation…' : 'Télécharger le PDF'}
          </button>
          <Link href="/atelier/creer" className="btn line tight">
            Changer de portrait
          </Link>
        </div>
        {problem && (
          <p className="error" role="alert">
            {problem}
          </p>
        )}
      </div>
    </dialog>
  );
}
