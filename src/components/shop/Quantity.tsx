'use client';

import s from './Quantity.module.css';

export function Quantity({
  value,
  max,
  min = 1,
  onChange,
  label,
}: {
  value: number;
  max: number;
  min?: number;
  onChange: (value: number) => void;
  label: string;
}) {
  return (
    <div className={s.box} role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Un de moins">
        −
      </button>
      <output className="num">{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Un de plus">
        +
      </button>
    </div>
  );
}
