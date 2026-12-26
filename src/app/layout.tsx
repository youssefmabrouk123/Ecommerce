import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { BRAND } from '@/config/shop';
import { KIT_SCRIPT, kitCss } from '@/lib/kit-css';
import { siteUrl } from '@/server/konnect';
import './globals.css';

const text = localFont({ src: './fonts/rubik.woff2', weight: '300 900', variable: '--font-text', display: 'swap' });
const num = localFont({ src: './fonts/handjet.woff2', weight: '100 900', variable: '--font-num', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${BRAND.name}. ${BRAND.pitch}`, template: `%s | ${BRAND.name}` },
  description:
    'Transformez votre photo en tableau de briques : 2 500 briques à poser, 16 thèmes, un guide pas à pas en ligne. Livraison et paiement à la livraison partout en Tunisie.',
  openGraph: { type: 'website', locale: 'fr_TN', siteName: BRAND.name },
};

export const viewport: Viewport = { themeColor: '#ff8c61' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" data-kit="pop" className={`${text.variable} ${num.variable}`} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: kitCss }} />
        <script dangerouslySetInnerHTML={{ __html: KIT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
