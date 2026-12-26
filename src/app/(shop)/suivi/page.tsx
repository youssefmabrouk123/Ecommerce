import type { Metadata } from 'next';
import { TrackPage } from '@/components/shop/TrackPage';

export const metadata: Metadata = {
  title: 'Suivre ma commande',
  description: 'Retrouvez votre commande avec son numéro et votre téléphone.',
};

export default function Page() {
  return <TrackPage />;
}
