import type { MetadataRoute } from 'next';
import { siteOrigin } from '../../site.config.mjs';
import { localePath, stripLocalePrefix, supportedLocales } from '@/lib/i18n';
import { getCatalogPages } from '@/lib/source';

export const dynamic = 'force-static';

const HIGH_PRIORITY_DOC_ROUTES = new Set([
  '/humite/overview',
  '/humite/getting-started',
  '/humite/user-guide',
  '/humite/architecture',
  '/humite/api',
]);

function getLatestIsoDate(dates: Array<string | undefined>): string | undefined {
  let latestMs = -Infinity;
  let latestIso: string | undefined;
  for (const raw of dates) {
    if (!raw) continue;
    const ms = Date.parse(raw);
    if (!Number.isNaN(ms) && ms > latestMs) {
      latestMs = ms;
      latestIso = raw;
    }
  }
  return latestIso;
}

function getRouteCrawlHints(baseRoute: string): {
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
  priority: number;
} {
  if (baseRoute === '/') {
    return { changeFrequency: 'weekly', priority: 1.0 };
  }
  if (baseRoute === '/changelog/') {
    return { changeFrequency: 'daily', priority: 0.85 };
  }
  if (baseRoute === '/humite/') {
    return { changeFrequency: 'weekly', priority: 0.9 };
  }
  if (HIGH_PRIORITY_DOC_ROUTES.has(baseRoute)) {
    return { changeFrequency: 'weekly', priority: 0.8 };
  }
  return { changeFrequency: 'monthly', priority: 0.7 };
}

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];

  for (const locale of supportedLocales) {
    const pages = getCatalogPages(locale);
    const lastModByRoute = new Map<string, string>();
    for (const page of pages) {
      if (page.lastModified) {
        lastModByRoute.set(page.route, page.lastModified);
      }
    }

    const latestLocaleMod = getLatestIsoDate(pages.map(page => page.lastModified));
    const homeRoute = localePath('/', locale);
    const changelogRoute = localePath('/changelog/', locale);
    if (latestLocaleMod) {
      lastModByRoute.set(homeRoute, latestLocaleMod);
      lastModByRoute.set(changelogRoute, latestLocaleMod);
    }

    const routes = [homeRoute, changelogRoute, ...pages.map(page => page.route)];

    for (const route of routes) {
      const baseRoute = stripLocalePrefix(route);
      const zhUrl = `${siteOrigin}${localePath(route, 'zh')}`;
      const enUrl = `${siteOrigin}${localePath(route, 'en')}`;
      const lastModified = lastModByRoute.get(route);
      const { changeFrequency, priority } = getRouteCrawlHints(baseRoute);

      entries.push({
        url: `${siteOrigin}${route}`,
        ...(lastModified ? { lastModified } : {}),
        changeFrequency,
        priority,
        alternates: {
          languages: {
            'zh-CN': zhUrl,
            en: enUrl,
            'x-default': zhUrl,
          },
        },
      });
    }
  }

  return entries;
}
