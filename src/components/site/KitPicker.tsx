'use client';

import { useId } from 'react';
import { KITS, type Kit, type KitId } from '@/engine/kits';
import s from './KitPicker.module.css';

/** The five bricks of a kit, side by side. */
export function Strip({ kit, numbers = false }: { kit: Kit; numbers?: boolean }) {
  return (
    <span className={s.strip} aria-hidden data-kit={kit.id}>
      {kit.colors.map((color, i) => (
        <span key={color.hex} style={{ backgroundColor: color.hex, color: `var(--on${i + 1})` }}>
          {numbers && <b className="num">{i + 1}</b>}
        </span>
      ))}
    </span>
  );
}

interface Props {
  value: KitId;
  onChange: (id: KitId) => void;
  /** Compact: strips only, names read by screen readers. */
  compact?: boolean;
  stock?: Record<KitId, number>;
}

export function KitPicker({ value, onChange, compact = false, stock }: Props) {
  const name = useId();
  return (
    <fieldset className={compact ? s.compact : s.list}>
      <legend className="sr">Couleurs du coffret</legend>
      {KITS.map((kit) => (
        <label key={kit.id} className={s.option} data-on={kit.id === value} title={compact ? kit.name : undefined}>
          <input type="radio" name={name} value={kit.id} checked={kit.id === value} onChange={() => onChange(kit.id)} />
          <Strip kit={kit} />
          <span className={compact ? 'sr' : s.text}>
            <strong>{kit.name}</strong>
            {!compact && <span>{stock && stock[kit.id] === 0 ? 'Épuisé pour le moment' : kit.tagline}</span>}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
