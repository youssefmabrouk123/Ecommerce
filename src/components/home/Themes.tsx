'use client';

/* eslint-disable @next/next/no-img-element -- 50 × 50 pixels, enlarged on purpose */
import type { CSSProperties } from 'react';
import { THEMES, type Theme } from '@/engine/mosaic';
import { useKit } from '@/lib/kit-store';
import s from './Themes.module.css';

const FAMILIES: { id: Theme['family']; name: string; text: string }[] = [
  { id: 'photo', name: 'La photo telle quelle', text: 'Tout y est, décor compris. Seule la matière change.' },
  { id: 'tunisie', name: 'D’ici', text: 'Une porte de la médina, un tapis de Kairouan, une fouta ou la mer derrière vous.' },
  { id: 'graphique', name: 'Grand spectacle', text: 'L’atelier détoure la personne et construit un décor derrière elle.' },
];

export function Themes() {
  const [kit] = useKit();
  return (
    <section className={`band ${s.themes}`} id="themes">
      <div className="wrap">
        <div className={s.head}>
          <h2>Seize thèmes dans la même boîte</h2>
          <p>
            Tous se montent avec les cinq couleurs de votre coffret : l’atelier compte les briques pour vous. Et quand vous voulez changer,
            démontez et recommencez avec une autre photo.
          </p>
        </div>
        {FAMILIES.map((family) => {
          const list = THEMES.filter((t) => t.family === family.id);
          return (
            <div key={family.id} className={s.family}>
              <div className={s.about}>
                <h3>{family.name}</h3>
                <p>{family.text}</p>
              </div>
              <ul className={s.list} style={{ '--n': list.length } as CSSProperties} tabIndex={0} aria-label={family.name}>
                {list.map((theme) => (
                  <li key={theme.id}>
                    <span className="bricks">
                      <img src={`/mosaiques/${kit.id}/papi-${theme.id}.png`} alt="" loading="lazy" />
                    </span>
                    <strong>{theme.name}</strong>
                    <span>{theme.blurb}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}
