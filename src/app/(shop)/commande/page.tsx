import type { Metadata } from 'next';
import { CheckoutPage } from '@/components/shop/CheckoutPage';
import { getShop } from '@/server/settings';

export const metadata: Metadata = { title: 'Commander', robots: { index: false } };

export default function Page() {
  return <CheckoutPage shop={getShop()} />;
}
