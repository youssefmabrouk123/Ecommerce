'use client';

import { NEUTRAL, type Settings } from '@/engine/mosaic';
import s from './Tools.module.css';

const SLIDERS: [keyof Settings, string, string, string][] = [
  ['light', 'Lumière', 'Plus sombre', 'Plus clair'],
  ['contrast', 'Contraste', 'Plus doux', 'Plus marqué'],
  ['detail', 'Détails', 'Plus lisse', 'Plus fin'],
];

export function Tuner({ value, onChange }: { value: Settings; onChange: (settings: Settings) => void }) {
  return (
    <div className={s.tuner}>
      {SLIDERS.map(([key, name, less, more]) => (
        <label key={key} className={s.slider}>
          <span>{name}</span>
          <input
            type="range"
            min={-100}
            max={100}
            value={Math.round(value[key] * 100)}
            onChange={(e) => onChange({ ...value, [key]: Number(e.target.value) / 100 })}
          />
          <small>
            <span>{less}</span>
            <span>{more}</span>
          </small>
        </label>
      ))}
      <button type="button" className="btn line tight" disabled={SLIDERS.every(([key]) => value[key] === 0)} onClick={() => onChange(NEUTRAL)}>
        Revenir au réglage automatique
      </button>
    </div>
  );
}
