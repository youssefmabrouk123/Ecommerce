'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { KitPicker } from '@/components/site/KitPicker';
import { money } from '@/config/format';
import { DELIVERY_DAYS, LIMITS } from '@/config/shop';
import { addToCart } from '@/lib/cart-store';
import { useKit } from '@/lib/kit-store';
import type { ShopInfo } from '@/shared/types';
import { Quantity } from './Quantity';
import s from './BuyBox.module.css';

/** `follow`: on a phone, a small bar stands in for the button while it is out of sight. */
export function BuyBox({ shop, follow = false }: { shop: ShopInfo; follow?: boolean }) {
  const [kit, setKit] = useKit();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(0);
  const left = shop.stock[kit.id];
  const most = Math.min(LIMITS.perOrder, Math.max(1, left));
  const wanted = Math.min(quantity, most);
  const button = useRef<HTMLButtonElement>(null);
  const [away, setAway] = useState(false);

  useEffect(() => {
    if (!follow) return;
    const watcher = new IntersectionObserver(([entry]) => setAway(!entry.isIntersecting));
    watcher.observe(button.current!);
    return () => watcher.disconnect();
  }, [follow]);
  const add = () => {
    addToCart(kit.id, wanted);
    setAdded(wanted);
  };
  const buttonText = left === 0 ? 'Épuisé' : 'Ajouter au panier';

  return (
    <div className={s.box}>
      <p className={s.price}>
        <span className="num">{money(shop.price)}</span>
        <span className="small quiet">taxes comprises, livraison {shop.shipping ? money(shop.shipping) : 'offerte'}</span>
      </p>
      <div>
        <p className="label">Couleurs du coffret</p>
        <p className="small quiet">Elles sont définitives. Les seize thèmes marchent avec les quatre coffrets.</p>
      </div>
      <KitPicker
        value={kit.id}
        stock={shop.stock}
        onChange={(id) => {
          setKit(id);
          setAdded(0);
        }}
      />
      <div className={s.add}>
        <Quantity value={wanted} max={most} onChange={setQuantity} label="Nombre de coffrets" />
        <button ref={button} type="button" className="btn" disabled={left === 0} onClick={add}>
          {buttonText}
        </button>
      </div>
      <div className={s.after} aria-live="polite">
        {added > 0 ? (
          <p className={s.added}>
            <strong>
              {added > 1 ? `${added} coffrets ${kit.name} ajoutés` : `Coffret ${kit.name} ajouté`}
            </strong>
            <Link href="/panier" className="link">
              Voir le panier
            </Link>
          </p>
        ) : (
          <p className="small">
            {left === 0 && 'Ce coffret revient bientôt. Les autres couleurs sont peut-être disponibles.'}
            {left > 0 && left <= 5 && <strong>Plus que {left} en stock. </strong>}
            {left > 0 && `Livré en ${DELIVERY_DAYS}. Payez à la livraison${shop.cardPayment ? ' ou par carte' : ''}.`}
          </p>
        )}
      </div>
      {away && (
        <div className={s.bar}>
          <p>
            <strong>Coffret {kit.name}</strong>
            <span className="num">{added ? (added > 1 ? 'Ajoutés' : 'Ajouté') : money(shop.price)}</span>
          </p>
          {added ? (
            <Link href="/panier" className="btn">
              Voir le panier
            </Link>
          ) : (
            <button type="button" className="btn" disabled={left === 0} onClick={add}>
              {buttonText}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
