import type { Metadata } from 'next';
import { CartPage } from '@/components/shop/CartPage';
import { getShop } from '@/server/settings';

export const metadata: Metadata = { title: 'Votre panier', robots: { index: false } };

export default function Page() {
  return <CartPage shop={getShop()} />;
}
