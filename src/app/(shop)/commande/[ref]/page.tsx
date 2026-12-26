import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { OrderPage } from '@/components/shop/OrderPage';
import { refreshPayment, viewOrder } from '@/server/orders';
import { getSeller } from '@/server/settings';

export const metadata: Metadata = { title: 'Votre commande', robots: { index: false }, referrer: 'no-referrer' };

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ ref: string }>;
  searchParams: Promise<{ t?: string | string[] }>;
}) {
  const { ref } = await params;
  const { t } = await searchParams;
  const token = typeof t === 'string' ? t : '';
  if (!viewOrder(ref, token)) notFound();
  await refreshPayment(ref);
  return <OrderPage initial={viewOrder(ref, token)!} token={token} seller={getSeller()} />;
}
