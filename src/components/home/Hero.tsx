'use client';

import Link from 'next/link';
import { useState } from 'react';
import { money } from '@/config/format';
import { Wall } from '@/components/wall/Wall';
import { KitPicker } from '@/components/site/KitPicker';
import { THEMES } from '@/engine/mosaic';
import { useKit } from '@/lib/kit-store';
import s from './Hero.module.css';

const FIRST = THEMES.findIndex((t) => t.id === 'rayons');

export function Hero({ price }: { price: number }) {
  const [kit, setKit] = useKit();
  const [shown, setShown] = useState({ now: FIRST, before: FIRST, turn: 0 });
  const theme = THEMES[shown.now];
  const src = (index: number) => `/mosaiques/${kit.id}/papi-${THEMES[index].id}.png`;
  const move = (by: number) =>
    setShown(({ now, turn }) => ({ now: (now + by + THEMES.length) % THEMES.length, before: now, turn: turn + 1 }));

  return (
    <section className={`wrap ${s.hero}`}>
      <div className={s.scene}>
        <Wall eager className={s.stage}>
          {/* eslint-disable @next/next/no-img-element -- 50 × 50 pixels, enlarged on purpose */}
          <img src={src(shown.before)} alt="" />
          <img
            key={shown.turn}
            className={shown.turn ? s.enter : undefined}
            src={src(shown.now)}
            alt={`Portrait d’un grand-père coiffé d’une chéchia, en briques, thème ${theme.name}`}
          />
        </Wall>
      </div>

      <div className={s.words}>
        <h1>Votre photo, en&nbsp;2&nbsp;500{' '}briques.</h1>
        <p className={s.lead}>Un kit à monter vous-même. Choisissez la photo et le thème en ligne, puis laissez-vous guider, brique par brique.</p>
        <div className={`row ${s.actions}`}>
          <Link href="/essayer" className="btn">
            Essayer avec ma photo
          </Link>
          <Link href="/kit" className="btn line">
            Commander, {money(price)}
          </Link>
        </div>
        <p className={`small ${s.promise}`}>Payez à la livraison, partout en Tunisie.</p>
      </div>

      <div className={s.label}>
        <div className={s.title} aria-live="polite">
          <strong>{theme.name}</strong>
          <span>
            <span className="sr">Coffret </span>
            {kit.name}
          </span>
        </div>
        <div className={s.arrows}>
          <button type="button" onClick={() => move(-1)} aria-label="Thème précédent">
            <Arrow left />
          </button>
          <button type="button" onClick={() => move(1)} aria-label="Thème suivant">
            <Arrow />
          </button>
        </div>
        <KitPicker compact value={kit.id} onChange={setKit} />
      </div>
    </section>
  );
}

const Arrow = ({ left = false }) => (
  <svg width="22" height="22" viewBox="0 0 11 11" shapeRendering="crispEdges" fill="currentColor" aria-hidden style={left ? { transform: 'scaleX(-1)' } : undefined}>
    <path d="M3 1h2v1h1v1h1v1h1v1h1v1H8v1H7v1H6v1H5v1H3V9h1V8h1V7h1V6h1V5H6V4H5V3H4V2H3z" />
  </svg>
);
