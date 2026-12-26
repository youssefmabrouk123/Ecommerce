import Link from 'next/link';
import { showPhone } from '@/config/format';
import { BRAND } from '@/config/shop';
import type { Seller } from '@/shared/types';
import { ArabicWord } from './Logo';
import s from './Footer.module.css';

const COLUMNS = [
  {
    title: 'La boutique',
    links: [
      ['/kit', 'Le kit'],
      ['/essayer', 'Essayer avec ma photo'],
      ['/panier', 'Mon panier'],
      ['/suivi', 'Suivre ma commande'],
    ],
  },
  {
    title: 'Le montage',
    links: [
      ['/atelier', 'Entrer mon code'],
      ['/aide', 'Questions fréquentes'],
    ],
  },
  {
    title: 'Vos droits',
    links: [
      ['/conditions', 'Conditions de vente'],
      ['/conditions#retours', 'Retours et remboursements'],
      ['/confidentialite', 'Vos données'],
      ['/mentions-legales', 'Mentions légales'],
    ],
  },
] as const;

export function Footer({ seller }: { seller: Seller }) {
  const instagram = seller.instagram.replace(/^@/, '');
  return (
    <footer className={s.footer}>
      <div className={`wrap ${s.top}`}>
        <div className={s.about}>
          <ArabicWord height={46} />
          <p>
            {BRAND.name}, « mosaïque ». À Carthage, à Dougga et à El Jem, on en couvrait les sols il y a dix-huit siècles. Nous avons
            gardé l’idée et changé la pierre pour la brique.
          </p>
        </div>
        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2>{column.title}</h2>
            <ul>
              {column.links.map(([href, text]) => (
                <li key={href}>
                  <Link href={href}>{text}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        {(seller.phone || seller.whatsapp || seller.email || instagram || seller.facebook) && (
          <div>
            <h2>Nous joindre</h2>
            <ul>
              {seller.phone && (
                <li>
                  <a href={`tel:+216${seller.phone.replace(/\D/g, '')}`}>{showPhone(seller.phone.replace(/\D/g, ''))}</a>
                </li>
              )}
              {seller.whatsapp && (
                <li>
                  <a href={`https://wa.me/216${seller.whatsapp.replace(/\D/g, '')}`}>WhatsApp</a>
                </li>
              )}
              {seller.email && (
                <li>
                  <a href={`mailto:${seller.email}`}>{seller.email}</a>
                </li>
              )}
              {instagram && (
                <li>
                  <a href={`https://www.instagram.com/${encodeURIComponent(instagram)}/`}>Instagram</a>
                </li>
              )}
              {seller.facebook.startsWith('https://') && (
                <li>
                  <a href={seller.facebook}>Facebook</a>
                </li>
              )}
            </ul>
          </div>
        )}
      </div>
      <div className="wrap">
        <p className={s.legal}>
          Briques compatibles avec les grandes marques. LEGO® est une marque du groupe LEGO, qui ne fabrique, ne finance et n’approuve ni ce
          site ni ce kit.
        </p>
      </div>
    </footer>
  );
}
