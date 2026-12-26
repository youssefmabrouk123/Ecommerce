'use client';

/* eslint-disable @next/next/no-img-element */
import { useId, useState, type ChangeEvent, type DragEvent } from 'react';
import s from './PhotoPicker.module.css';

const EXAMPLES = [
  ['papi', 'un grand-père en chéchia'],
  ['couple', 'un couple'],
  ['ines', 'une jeune femme'],
  ['sami', 'un jeune homme barbu'],
  ['chat', 'un chat'],
] as const;

export function PhotoPicker({ onPick, problem, busy }: { onPick: (photo: Blob | string) => void; problem: string; busy: boolean }) {
  const id = useId();
  const [over, setOver] = useState(false);
  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) onPick(file);
  };
  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    const file = event.dataTransfer.files[0];
    if (file) onPick(file);
  };

  return (
    <div className={s.picker}>
      <div
        className={s.zone}
        data-over={over}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
      >
        <input id={id} type="file" accept="image/*" onChange={pick} disabled={busy} className="sr" />
        {busy ? (
          <p className={s.busy} role="status">
            <span className={s.blocks} aria-hidden>
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
            On cherche le visage…
          </p>
        ) : (
          <>
            <label htmlFor={id} className="btn">
              Choisir une photo
            </label>
            <p>Un visage de près, bien éclairé. La photo ne quitte pas votre appareil.</p>
          </>
        )}
        {problem && (
          <p className="error" role="alert">
            {problem}
          </p>
        )}
      </div>
      <div className={s.examples}>
        <p>Pas de photo sous la main ? Prenez l’une de celles-ci.</p>
        <ul>
          {EXAMPLES.map(([name, alt]) => (
            <li key={name}>
              <button type="button" disabled={busy} onClick={() => onPick(`/images/exemples/${name}.jpg`)}>
                <img src={`/images/exemples/${name}.jpg`} alt={`Exemple : ${alt}`} width={720} height={720} />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
