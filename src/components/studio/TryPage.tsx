'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { KitPicker } from '@/components/site/KitPicker';
import { money } from '@/config/format';
import { packGrid } from '@/engine/mosaic';
import { addToCart, useCart } from '@/lib/cart-store';
import { useKit } from '@/lib/kit-store';
import { save } from '@/lib/storage';
import type { ShopInfo } from '@/shared/types';
import { Studio, type Design } from './Studio';
import s from './TryPage.module.css';

export function TryPage({ shop }: { shop: ShopInfo }) {
  const [kit, setKit] = useKit();
  return (
    <section className={`wrap ${s.page}`}>
      <Studio
        kit={kit}
        before={
          <>
            <h1>Votre photo en briques, tout de suite</h1>
            <p>Essayez autant de photos et de thèmes que vous voulez, c’est gratuit. Ce que vous voyez ici est ce que vous monterez.</p>
            <p>
              Vous avez déjà la boîte ?{' '}
              <Link href="/atelier" className="link">
                Entrez votre code
              </Link>
            </p>
          </>
        }
        aside={
          <div className={s.kits}>
            <h2>Coffret {kit.name}</h2>
            <KitPicker compact value={kit.id} onChange={setKit} />
          </div>
        }
        actions={(design) => <Order design={design} shop={shop} />}
      />
    </section>
  );
}

function Order({ design, shop }: { design: Design; shop: ShopInfo }) {
  const [kit] = useKit();
  const router = useRouter();
  const inCart = useCart().some((l) => l.kit === kit.id);
  const left = shop.stock[kit.id];

  // offered again in the workshop, once the box has arrived
  useEffect(() => save('draft', { theme: design.theme, grid: packGrid(design.grid), at: Date.now() }), [design]);

  return (
    <div className={s.order}>
      <p>
        <strong>Coffret {kit.name}</strong>
        <span className="num">{money(shop.price)}</span>
      </p>
      <button
        type="button"
        className="btn"
        disabled={left === 0}
        onClick={() => {
          if (!inCart) addToCart(kit.id);
          router.push('/panier');
        }}
      >
        {left === 0 ? 'Épuisé' : inCart ? 'Voir le panier' : 'Commander ce coffret'}
      </button>
    </div>
  );
}
