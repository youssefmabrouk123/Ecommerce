import type { Metadata } from 'next';
import { PrivacyPage } from '@/components/site/Pages';
import { getShop } from '@/server/settings';

export const metadata: Metadata = { title: 'Vos données', alternates: { canonical: '/confidentialite' } };

export default function Page() {
  return <PrivacyPage shop={getShop()} />;
}
