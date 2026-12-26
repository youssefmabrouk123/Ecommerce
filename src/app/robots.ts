import type { MetadataRoute } from 'next';
import { siteUrl } from '@/server/konnect';

export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/gestion', '/api/', '/commande', '/panier', '/atelier/'] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
