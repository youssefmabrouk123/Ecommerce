'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BRAND } from '@/config/shop';
import { countUnits, useCart } from '@/lib/cart-store';
import { Mark } from './Logo';
import s from './Header.module.css';

const LINKS = [
  ['/kit', 'Le kit'],
  ['/#themes', 'Les thèmes'],
  ['/essayer', 'Essayer'],
  ['/suivi', 'Suivre ma commande'],
] as const;

export function Header() {
  const count = countUnits(useCart());
  const path = usePathname();
  return (
    <header className={s.header}>
      <div className={`wrap ${s.bar}`}>
        <Link href="/" className={s.brand} aria-label={`${BRAND.name}, accueil`}>
          <Mark size={42} />
          <span>{BRAND.name}</span>
        </Link>
        <nav className={s.links} aria-label="Boutique">
          {LINKS.map(([href, text]) => (
            <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}>
              {text}
            </Link>
          ))}
        </nav>
        <div className={s.side}>
          <Link href="/atelier" className={s.code}>
            J’ai un code
          </Link>
          <Link href="/panier" className={s.cart}>
            Panier
            {count > 0 && (
              <span className={`num ${s.count}`}>
                {count}
                <span className="sr">{count > 1 ? ' coffrets' : ' coffret'}</span>
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
