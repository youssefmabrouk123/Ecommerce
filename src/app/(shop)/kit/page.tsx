import type { Metadata } from 'next';
import { KitPage } from '@/components/shop/KitPage';
import { BRAND } from '@/config/shop';
import { KITS } from '@/engine/kits';
import { siteUrl } from '@/server/konnect';
import { getShop } from '@/server/settings';

export const metadata: Metadata = {
  title: 'Le kit portrait en briques',
  description: '3 500 briques, une plaque de 40 cm, un cadre et un code pour transformer votre photo en plan de montage. Quatre coffrets de couleurs, 16 thèmes.',
  alternates: { canonical: '/kit' },
};

export default function Page() {
  const shop = getShop();
  const product = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `Kit portrait en briques ${BRAND.name}`,
    description: metadata.description,
    image: [`${siteUrl()}/images/contenu-pop.webp`, `${siteUrl()}/images/macro-pop.webp`],
    brand: { '@type': 'Brand', name: BRAND.name },
    offers: KITS.map((kit) => ({
      '@type': 'Offer',
      name: `Coffret ${kit.name}`,
      sku: kit.id,
      url: `${siteUrl()}/kit`,
      priceCurrency: 'TND',
      price: (shop.price / 1000).toFixed(3),
      availability: `https://schema.org/${shop.stock[kit.id] > 0 ? 'InStock' : 'OutOfStock'}`,
    })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(product).replace(/</g, '\\u003c') }} />
      <KitPage shop={shop} />
    </>
  );
}
