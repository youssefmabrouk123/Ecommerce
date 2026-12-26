import Link from 'next/link';
import { Facts } from '@/components/site/Facts';
import { Faq } from '@/components/site/Faq';
import { faq } from '@/config/faq';
import type { ShopInfo } from '@/shared/types';
import { GuideDemo } from './GuideDemo';
import { Hero } from './Hero';
import { Offer } from './Offer';
import { Steps } from './Steps';
import { Themes } from './Themes';
import s from './HomePage.module.css';

export function HomePage({ shop }: { shop: ShopInfo }) {
  return (
    <>
      <Hero price={shop.price} />
      <Steps />
      <Themes />
      <GuideDemo />
      <Offer shop={shop} />
      <Facts shop={shop} />
      <section className={`band wrap ${s.faq}`}>
        <div className={s.side}>
          <h2>Avant de vous lancer</h2>
          <Link href="/aide" className="link">
            Toutes les questions
          </Link>
        </div>
        <Faq items={faq(shop.cardPayment).filter((item) => item.top)} />
      </section>
    </>
  );
}
