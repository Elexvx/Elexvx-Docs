import type { MetadataRoute } from 'next';
import { siteOrigin } from '../../site.config.mjs';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/search-index.json', '/search-index.en.json'],
    },
    sitemap: `${siteOrigin}/sitemap.xml`,
  };
}
