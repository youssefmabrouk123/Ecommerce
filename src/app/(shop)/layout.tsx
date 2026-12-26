import { Footer } from '@/components/site/Footer';
import { Header } from '@/components/site/Header';
import { getSeller } from '@/server/settings';

export const dynamic = 'force-dynamic';

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main>{children}</main>
      <Footer seller={getSeller()} />
    </>
  );
}
