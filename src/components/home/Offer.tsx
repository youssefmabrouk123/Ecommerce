'use client';

/* eslint-disable @next/next/no-img-element */
import { BuyBox } from '@/components/shop/BuyBox';
import { BOX, SIDE_CM } from '@/config/shop';
import { useKit } from '@/lib/kit-store';
import type { ShopInfo } from '@/shared/types';
import s from './Offer.module.css';

const ART = { pop: 'couple-nuit', 'sidi-bou': 'ines-margoum', carthage: 'sami-medina', 'noir-blanc': 'couple-coeurs' } as const;

export function Offer({ shop }: { shop: ShopInfo }) {
  const [kit] = useKit();
  return (
    <section className={`band ${s.offer}`} id="kit">
      <div className={`wrap ${s.grid}`}>
        <div className={s.picture}>
          <span className="bricks">
            <img src={`/mosaiques/${kit.id}/${ART[kit.id]}.png`} alt={`Un portrait monté avec le coffret ${kit.name}`} loading="lazy" />
          </span>
          <p className="small">
            {SIDE_CM} × {SIDE_CM} cm une fois monté, plus le cadre.
          </p>
        </div>
        <div className={s.buy}>
          <h2>Quatre coffrets, un seul prix</h2>
          <BuyBox shop={shop} />
          <div>
            <h3 className={s.inside}>Dans la boîte</h3>
            <ul className={s.list}>
              {BOX.map(([what, detail]) => (
                <li key={what}>
                  <strong>{what}</strong>, {detail}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
