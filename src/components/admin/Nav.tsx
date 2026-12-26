'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Mark } from '@/components/site/Logo';
import { api } from '@/lib/api';
import s from './Admin.module.css';

const LINKS = [
  ['/gestion', 'Accueil'],
  ['/gestion/commandes', 'Commandes'],
  ['/gestion/codes', 'Codes'],
  ['/gestion/stock', 'Stock'],
  ['/gestion/reglages', 'Réglages'],
] as const;

export function Nav() {
  const path = usePathname();
  const router = useRouter();
  return (
    <header className={s.nav}>
      <div className="wrap">
        <Link href="/" className={s.brand}>
          <Mark size={34} />
          <span className="sr">Voir la boutique</span>
        </Link>
        <nav aria-label="Gestion">
          {LINKS.map(([href, text]) => {
            const here = href === '/gestion' ? path === href : path.startsWith(href);
            return (
              <Link key={href} href={href} aria-current={here ? 'page' : undefined}>
                {text}
              </Link>
            );
          })}
        </nav>
        <button
          type="button"
          onClick={async () => {
            await api('/api/admin/logout', { method: 'POST' }).catch(() => {});
            router.push('/gestion');
            router.refresh();
          }}
        >
          Quitter
        </button>
      </div>
    </header>
  );
}
