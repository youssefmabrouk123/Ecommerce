import type { MetadataRoute } from 'next';
import { BRAND } from '@/config/shop';

/** Lets the workshop be added to the home screen: a build lasts several evenings. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `L’atelier ${BRAND.name}`,
    short_name: BRAND.name,
    description: BRAND.pitch,
    lang: 'fr',
    start_url: '/atelier',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#ff8c61',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/icone-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
