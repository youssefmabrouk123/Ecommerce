import type { Metadata } from 'next';
import { Order } from '@/components/admin/Order';

export const metadata: Metadata = { title: 'Commande' };

export default async function Page({ params }: { params: Promise<{ ref: string }> }) {
  return <Order reference={(await params).ref} />;
}
