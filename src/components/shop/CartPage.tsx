'use client';

import Link from 'next/link';
import { Strip } from '@/components/site/KitPicker';
import { money, plural } from '@/config/format';
import { LIMITS } from '@/config/shop';
import { getKit } from '@/engine/kits';
import { countUnits, setQuantity, totals, useCart } from '@/lib/cart-store';
import type { ShopInfo } from '@/shared/types';
import { Quantity } from './Quantity';
import { Totals } from './Totals';
import s from './Cart.module.css';

export function CartPage({ shop }: { shop: ShopInfo }) {
  const lines = useCart();
  const sums = totals(lines, shop);

  if (!lines.length) {
    return (
      <section className={`wrap band ${s.empty}`}>
        <h1>Votre panier est vide</h1>
        <p>Choisissez un coffret, ou voyez d’abord ce que donne votre photo.</p>
        <div className="row">
          <Link href="/kit" className="btn">
            Choisir un coffret
          </Link>
          <Link href="/essayer" className="btn line">
            Essayer avec ma photo
          </Link>
        </div>
      </section>
    );
  }

  const short = lines.some((l) => l.quantity > shop.stock[l.kit]);
  return (
    <section className={`wrap ${s.page}`}>
      <h1>Votre panier</h1>
      <div className={s.columns}>
        <ul className={s.lines}>
          {lines.map(({ kit: id, quantity }) => {
            const kit = getKit(id);
            const left = shop.stock[id];
            return (
              <li key={id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/images/contenu-${id}.webp`} alt="" width={1440} height={1080} />
                <div className={s.name}>
                  <strong>Coffret {kit.name}</strong>
                  <Strip kit={kit} />
                  {quantity > left && (
                    <p className="error">{left ? `Il n’en reste que ${left}.` : 'Épuisé : retirez-le pour continuer.'}</p>
                  )}
                </div>
                <Quantity
                  value={quantity}
                  max={Math.min(LIMITS.perOrder, Math.max(1, left))}
                  onChange={(n) => setQuantity(id, n)}
                  label={`Quantité, coffret ${kit.name}`}
                />
                <span className={`num ${s.amount}`}>{money(quantity * shop.price)}</span>
                <button type="button" className={`link small ${s.remove}`} onClick={() => setQuantity(id, 0)}>
                  Retirer<span className="sr"> le coffret {kit.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <aside className={s.summary}>
          <Totals {...sums} label={plural(countUnits(lines), 'coffret')} />
          {sums.missing > 0 && sums.shipping > 0 && (
            <p className="small">Encore {money(sums.missing)} d’achat et la livraison est offerte.</p>
          )}
          {short ? (
            <button type="button" className="btn" disabled>
              Commander
            </button>
          ) : (
            <Link href="/commande" className="btn">
              Commander
            </Link>
          )}
          <p className="small quiet">Vous ne payez rien maintenant si vous choisissez le paiement à la livraison.</p>
        </aside>
      </div>
    </section>
  );
}
