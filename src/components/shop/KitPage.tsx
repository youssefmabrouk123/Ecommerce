'use client';

/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { useState } from 'react';
import { Facts } from '@/components/site/Facts';
import { Faq } from '@/components/site/Faq';
import { Wall } from '@/components/wall/Wall';
import { faq } from '@/config/faq';
import { BOX, BUILD_HOURS, MIN_AGE, SIDE_CM } from '@/config/shop';
import { useKit } from '@/lib/kit-store';
import type { ShopInfo } from '@/shared/types';
import { BuyBox } from './BuyBox';
import s from './KitPage.module.css';

const ART = { pop: 'papi-rayons', 'sidi-bou': 'ines-margoum', carthage: 'sami-medina', 'noir-blanc': 'couple-coeurs' } as const;
const VIEWS = ['mur', 'contenu', 'macro', 'face'] as const;
type View = (typeof VIEWS)[number];
const NAMES: Record<View, string> = {
  mur: 'Le tableau au mur',
  contenu: 'Le contenu de la boîte',
  macro: 'Les briques de près',
  face: 'Le portrait de face',
};

export function KitPage({ shop }: { shop: ShopInfo }) {
  const [kit] = useKit();
  const [view, setView] = useState<View>('mur');
  const art = `/mosaiques/${kit.id}/${ART[kit.id]}.png`;

  return (
    <>
      <section className={`wrap ${s.top}`}>
        <div className={s.gallery}>
          <div className={s.view} data-view={view}>
            {view === 'mur' && (
              <Wall eager className={s.wall}>
                <img src={art} alt={`Un portrait en briques aux couleurs du coffret ${kit.name}, dans son cadre noir, sur un mur au soleil`} />
              </Wall>
            )}
            {(view === 'contenu' || view === 'macro') && (
              <img key={view} src={`/images/${view}-${kit.id}.webp`} width={1440} height={1080} alt={NAMES[view]} />
            )}
            {view === 'face' && (
              <span className="bricks">
                <img src={art} alt={NAMES.face} />
              </span>
            )}
          </div>
          <div className={s.thumbs} role="group" aria-label="Photos du kit">
            {VIEWS.map((v) => (
              <button key={v} type="button" onClick={() => setView(v)} aria-pressed={v === view} aria-label={NAMES[v]}>
                {v === 'mur' ? (
                  <Wall className={s.wall}>
                    <img src={art} alt="" />
                  </Wall>
                ) : (
                  <img src={v === 'face' ? art : `/images/${v}-${kit.id}.webp`} alt="" data-pixel={v === 'face'} />
                )}
              </button>
            ))}
          </div>
          <p className="small quiet">Images de synthèse. Les teintes réelles peuvent varier un peu d’un écran à l’autre.</p>
        </div>

        <div className={s.buy}>
          <div className={s.intro}>
            <h1>Le kit portrait</h1>
            <p>
              3 500 briques, une plaque de {SIDE_CM} cm et un code qui transforme n’importe quelle photo en plan de montage. À offrir, ou à
              garder pour un week-end de pluie.
            </p>
            <Link href="/essayer" className="link">
              Voir ma photo en briques d’abord
            </Link>
          </div>
          <BuyBox shop={shop} follow />
        </div>
      </section>

      <section className={`band ${s.details}`}>
        <div className={`wrap ${s.columns}`}>
          <div>
            <h2>Dans la boîte</h2>
            <dl>
              {BOX.map(([what, detail]) => (
                <div key={what}>
                  <dt>{what}</dt>
                  <dd>{detail}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h2>En chiffres</h2>
            <dl>
              {[
                ['Tableau', `${SIDE_CM} × ${SIDE_CM} cm, hors cadre`],
                ['Briques posées', '2 500'],
                ['Briques restantes', '1 000, à garder pour un autre portrait'],
                ['Temps de montage', `${BUILD_HOURS} seul`],
                ['Thèmes', '16, tous réalisables avec chaque coffret'],
                ['Âge', `dès ${MIN_AGE} ans`],
              ].map(([what, detail]) => (
                <div key={what}>
                  <dt>{what}</dt>
                  <dd>{detail}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        <div className="wrap">
          <p className={s.warning}>
            <strong>Attention, petites pièces.</strong> Ne convient pas aux enfants de moins de 3 ans : risque d’étouffement.
          </p>
        </div>
      </section>
      <Facts shop={shop} />
      <section className="band wrap">
        <h2 className={s.faqTitle}>On nous demande souvent</h2>
        <Faq items={faq(shop.cardPayment).filter((item) => item.top)} />
      </section>
    </>
  );
}
