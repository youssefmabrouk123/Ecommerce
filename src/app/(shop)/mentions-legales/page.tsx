import type { Metadata } from 'next';
import { LegalPage } from '@/components/site/Pages';
import { getSeller } from '@/server/settings';

export const metadata: Metadata = { title: 'Mentions légales', alternates: { canonical: '/mentions-legales' } };

export default function Page() {
  return <LegalPage seller={getSeller()} />;
}
