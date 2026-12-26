import type { Metadata } from 'next';
import Link from 'next/link';
import { Mark } from '@/components/site/Logo';

export const metadata: Metadata = { title: 'Page introuvable' };

export default function NotFound() {
  return (
    <main className="wrap band" style={{ display: 'grid', gap: 22, justifyItems: 'start', minHeight: '80vh', alignContent: 'center' }}>
      <Mark size={88} />
      <h1>Il manque une brique ici</h1>
      <p>Cette page n’existe pas, ou plus. Si vous cherchiez une commande, vérifiez son numéro et votre téléphone.</p>
      <div className="row">
        <Link href="/" className="btn">
          Retour à l’accueil
        </Link>
        <Link href="/suivi" className="btn line">
          Suivre ma commande
        </Link>
      </div>
    </main>
  );
}
