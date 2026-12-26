'use client';

import { useState, type CSSProperties, type PointerEvent } from 'react';
import { plural } from '@/config/format';
import { SECTIONS_PER_SIDE, sectionName, sectionOrigin } from '@/engine/guide';
import { GRID, PER_COLOR, SECTION, type Kit } from '@/engine/kits';
import s from './Tools.module.css';

type Brush = number | 'keep' | 'drop';

/** Changes bricks one by one, in an enlarged square of the picture. */
export function Retouch({
  grid,
  kit,
  counts,
  cutting,
  canUndo,
  zone,
  onZone,
  onPaint,
  onCut,
  onUndo,
}: {
  grid: Uint8Array;
  kit: Kit;
  counts: number[];
  /** The theme has a built background, so the cut-out can be corrected. */
  cutting: boolean;
  canUndo: boolean;
  zone: number;
  onZone: (zone: number) => void;
  onPaint: (stud: number, color: number) => boolean;
  onCut: (stud: number, inside: boolean) => void;
  onUndo: () => void;
}) {
  const [brush, setBrush] = useState<Brush>(0);
  const [note, setNote] = useState('');
  const active: Brush = typeof brush === 'string' && !cutting ? 0 : brush;
  const { column, row } = sectionOrigin(zone);

  const paint = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = Math.floor(((event.clientX - box.left) / box.width) * SECTION);
    const y = Math.floor(((event.clientY - box.top) / box.height) * SECTION);
    if (x < 0 || y < 0 || x >= SECTION || y >= SECTION) return;
    const stud = (row - 1 + y) * GRID + column - 1 + x;
    if (typeof active === 'number') {
      const done = onPaint(stud, active);
      setNote(done ? '' : `Plus de briques n° ${active + 1} : la boîte en contient ${PER_COLOR}. Libérez-en ailleurs.`);
    } else onCut(stud, active === 'keep');
  };

  return (
    <div className={s.retouch}>
      <div className={s.brushes} role="group" aria-label="Pinceau">
        {kit.colors.map((color, i) => (
          <button
            key={color.hex}
            type="button"
            className={s.swatch}
            aria-pressed={active === i}
            aria-label={`${i + 1}, ${color.name}, reste ${plural(PER_COLOR - counts[i], 'brique')}`}
            style={{ backgroundColor: `var(--c${i + 1})`, color: `var(--on${i + 1})` }}
            onClick={() => setBrush(i)}
          >
            <span className="num">{i + 1}</span>
          </button>
        ))}
        {cutting && (
          <>
            <button type="button" className={s.cut} aria-pressed={active === 'keep'} onClick={() => setBrush('keep')}>
              Garder
            </button>
            <button type="button" className={s.cut} aria-pressed={active === 'drop'} onClick={() => setBrush('drop')}>
              Effacer
            </button>
          </>
        )}
      </div>
      <p className="small quiet">
        {typeof active === 'number'
          ? 'Touchez une brique pour la remplacer. Touchez un autre carré du tableau pour l’agrandir.'
          : active === 'keep'
            ? 'Touchez ce qui manque à la personne.'
            : 'Touchez ce qui doit passer dans le décor.'}
      </p>
      <div className={s.editor}>
        <div
          className={s.zone}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            paint(e);
          }}
          onPointerMove={(e) => e.buttons > 0 && paint(e)}
          role="application"
          aria-label={`Carré ${sectionName(zone)} agrandi`}
        >
          {Array.from({ length: SECTION * SECTION }, (_, i) => {
            const color = grid[(row - 1 + Math.floor(i / SECTION)) * GRID + column - 1 + (i % SECTION)];
            return <i key={i} style={{ '--brick': `var(--c${color + 1})` } as CSSProperties} />;
          })}
        </div>
        <div className={s.moves}>
          <span className="num">{sectionName(zone)}</span>
          <div className={s.arrows} role="group" aria-label="Changer de carré">
            {(
              [
                ['↑', -SECTIONS_PER_SIDE, zone >= SECTIONS_PER_SIDE, 'au-dessus', 'up'],
                ['←', -1, zone % SECTIONS_PER_SIDE > 0, 'à gauche', 'left'],
                ['→', 1, zone % SECTIONS_PER_SIDE < SECTIONS_PER_SIDE - 1, 'à droite', 'right'],
                ['↓', SECTIONS_PER_SIDE, zone < SECTIONS_PER_SIDE * (SECTIONS_PER_SIDE - 1), 'au-dessous', 'down'],
              ] as const
            ).map(([sign, by, possible, where, area]) => (
              <button key={area} type="button" style={{ gridArea: area }} disabled={!possible} aria-label={`Carré ${where}`} onClick={() => onZone(zone + by)}>
                {sign}
              </button>
            ))}
          </div>
          <button type="button" className="btn line tight" disabled={!canUndo} onClick={onUndo}>
            Annuler
          </button>
        </div>
      </div>
      {note && (
        <p className="error" role="alert">
          {note}
        </p>
      )}
    </div>
  );
}
