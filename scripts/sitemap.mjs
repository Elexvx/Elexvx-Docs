import { siteOrigin } from '../site.config.mjs';
import { canonicalRoute, localePath } from '../src/lib/site-contract.mjs';

export { canonicalRoute };

/** Return all localized page routes defined by the generated catalog. */
export function getCatalogRoutes(catalog) {
  return Object.entries(catalog.locales).flatMap(([locale, data]) =>
    ['/', '/docs', ...data.pages.map(page => page.route)].map(route => localePath(route, locale)),
  );
}

export function escapeXml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
}

export function buildSitemapXml(catalog) {
  const lastModByRoute = new Map();
  for (const data of Object.values(catalog.locales)) {
    for (const page of data.pages) {
      if (page?.route && page?.lastModified) {
        lastModByRoute.set(page.route, page.lastModified);
      }
    }
  }

  const urls = getCatalogRoutes(catalog)
    .filter(route => !route.endsWith('/docs'))
    .map(route => {
      const zhUrl = siteOrigin + localePath(route, 'zh');
      const enUrl = siteOrigin + localePath(route, 'en');
      const lastMod = lastModByRoute.get(route);
      const lastModTag = lastMod ? `<lastmod>${escapeXml(lastMod)}</lastmod>` : '';
      return (
        `  <url><loc>${escapeXml(siteOrigin + route)}</loc>${lastModTag}` +
        `<xhtml:link rel="alternate" hreflang="zh-CN" href="${escapeXml(zhUrl)}"/>` +
        `<xhtml:link rel="alternate" hreflang="en" href="${escapeXml(enUrl)}"/>` +
        `<xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(zhUrl)}"/></url>`
      );
    })
    .join('\n');

  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
    urls +
    '\n</urlset>\n'
  );
}
