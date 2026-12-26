import type { Metadata } from 'next';
import { TermsPage } from '@/components/site/Pages';
import { getShop } from '@/server/settings';

export const metadata: Metadata = { title: 'Conditions de vente', alternates: { canonical: '/conditions' } };

export default function Page() {
  return <TermsPage shop={getShop()} />;
}
