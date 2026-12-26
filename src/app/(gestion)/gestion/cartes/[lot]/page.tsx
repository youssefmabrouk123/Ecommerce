import type { Metadata } from 'next';
import { Cards } from '@/components/admin/Cards';

export const metadata: Metadata = { title: 'Cartes à imprimer' };

export default async function Page({ params }: { params: Promise<{ lot: string }> }) {
  return <Cards batch={Number((await params).lot) || 0} />;
}
