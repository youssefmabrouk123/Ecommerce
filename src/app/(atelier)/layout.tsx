import Link from 'next/link';
import { Mark } from '@/components/site/Logo';
import { BRAND } from '@/config/shop';
import s from './layout.module.css';

export const dynamic = 'force-dynamic';

/** The workshop: a small header and nothing else, the screen is for building. */
export default function WorkshopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className={s.header}>
        <div className={`wrap ${s.bar}`}>
          <Link href="/atelier" className={s.brand}>
            <Mark size={34} />
            <span>L’atelier</span>
          </Link>
          <Link href="/">
            <span className="sr">Aller sur la boutique </span>
            {BRAND.name}
          </Link>
        </div>
      </header>
      <main className="wrap">{children}</main>
    </>
  );
}
