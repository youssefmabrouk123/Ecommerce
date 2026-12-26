import type { Metadata } from 'next';
import { HelpPage } from '@/components/site/Pages';
import { getShop } from '@/server/settings';

export const metadata: Metadata = { title: 'Questions fréquentes', alternates: { canonical: '/aide' } };

export default function Page() {
  return <HelpPage shop={getShop()} />;
}
