import type { Metadata } from 'next';
import { TryPage } from '@/components/studio/TryPage';
import { getShop } from '@/server/settings';

export const metadata: Metadata = {
  title: 'Essayer avec ma photo',
  description: 'Voyez votre photo transformée en portrait de 2 500 briques, dans 16 thèmes et 4 coffrets de couleurs. Gratuit, et la photo ne quitte pas votre appareil.',
  alternates: { canonical: '/essayer' },
};

export default function Page() {
  return <TryPage shop={getShop()} />;
}
