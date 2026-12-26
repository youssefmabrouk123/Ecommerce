import type { MetadataRoute } from 'next';
import { siteUrl } from '@/server/konnect';

export const dynamic = 'force-dynamic';

const PAGES = ['', '/kit', '/essayer', '/atelier', '/aide', '/suivi', '/conditions', '/confidentialite', '/mentions-legales'];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((path) => ({ url: `${siteUrl()}${path}` }));
}
