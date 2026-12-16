import { canonicalRoute, localePath } from '../src/lib/site-contract.mjs';

export { canonicalRoute };

/** Return all localized page routes defined by the generated catalog. */
export function getCatalogRoutes(catalog) {
  return Object.entries(catalog.locales).flatMap(([locale, data]) =>
    ['/', '/docs', '/changelog/', ...data.pages.map(page => page.route)].map(route => localePath(route, locale)),
  );
}
