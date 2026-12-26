import type { CSSProperties } from 'react';
import type { Edges } from '@/engine/guide';
import { SECTION, type Kit } from '@/engine/kits';
import s from './Board.module.css';

export type StudState = 'empty' | 'target' | 'placed';

/**
 * One building section: ten studs by ten.
 * Empty studs show their number, targets are the bricks to place now.
 */
export function Board({
  cells,
  state,
  kit,
  label,
  rowMark = null,
  edges = {},
  onStud,
}: {
  cells: number[];
  state: (stud: number) => StudState;
  kit: Kit;
  label: string;
  /** Row to point at, when building row by row. */
  rowMark?: number | null;
  /** Bricks already in place just around: they help to find the right spot on the plate. */
  edges?: Edges;
  onStud?: (stud: number) => void;
}) {
  return (
    <div className={s.board} role="img" aria-label={label} data-kit={kit.id}>
      {cells.map((color, i) => (
        <span
          key={i}
          className={s.stud}
          data-state={state(i)}
          onPointerDown={onStud ? () => onStud(i) : undefined}
          style={
            {
              '--brick': `var(--c${color + 1})`,
              '--text': `var(--on${color + 1})`,
              '--late': `${((i % SECTION) + Math.floor(i / SECTION)) * 16}ms`,
            } as CSSProperties
          }
        >
          {color + 1}
        </span>
      ))}
      {Object.entries(edges).map(([side, colors]) => (
        <span key={side} className={s.edge} data-side={side}>
          {colors.map((color, i) => (
            <i key={i} style={{ backgroundColor: `var(--c${color + 1})` }} />
          ))}
        </span>
      ))}
      {rowMark !== null && <i className={s.mark} style={{ top: `${rowMark * 10}%` }} />}
    </div>
  );
}
