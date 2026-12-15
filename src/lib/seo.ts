import type { Metadata } from 'next';
import { siteOrigin } from '../../site.config.mjs';
import { localePath, type Locale } from './i18n';
import { translate } from './messages';
import type { CatalogEntry, ModuleInfo } from './source';

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;

function buildOgImage(locale: Locale, kind: 'home' | 'humite', alt: string) {
  const filename = `${kind}-${locale}.png`;
  return {
    url: `${siteOrigin}/og/${filename}`,
    width: OG_WIDTH,
    height: OG_HEIGHT,
    type: 'image/png',
    alt,
  };
}

function buildSocialMetadata(
  locale: Locale,
  kind: 'home' | 'humite',
  type: 'website' | 'article',
  title: string,
  description: string,
  url: string,
): Pick<Metadata, 'openGraph' | 'twitter' | 'other'> {
  const image = buildOgImage(locale, kind, title);
  const ogLocale = locale === 'en' ? 'en' : 'zh_CN';
  const alternateLocale = locale === 'en' ? ['zh_CN'] : ['en'];

  return {
    openGraph: {
      type,
      url,
      siteName: translate('Elexvx 文档', locale),
      locale: ogLocale,
      alternateLocale,
      title,
      description,
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [{ url: image.url, width: OG_WIDTH, height: OG_HEIGHT, alt: title }],
    },
    other: {
      title,
    },
  };
}

export function buildHomeSeoMetadata(locale: Locale): Metadata {
  const title = translate('Elexvx 开发者文档', locale);
  const description = translate('Humite 自托管数字藏书阁的参考文档。', locale);
  const canonicalUrl = locale === 'en' ? `${siteOrigin}/en/` : `${siteOrigin}/`;

  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'zh-CN': `${siteOrigin}/`,
        en: `${siteOrigin}/en/`,
        'x-default': `${siteOrigin}/`,
      },
    },
    ...buildSocialMetadata(locale, 'home', 'website', title, description, canonicalUrl),
    robots: {
      index: true,
      follow: true,
    },
  };
}

export function buildDocMetadata(entry: CatalogEntry, locale: Locale): Metadata {
  const fullTitle = `${entry.title}${translate(' · Elexvx 文档', locale)}`;
  const canonicalUrl = `${siteOrigin}${entry.route}`;
  const zhUrl = `${siteOrigin}${localePath(entry.route, 'zh')}`;
  const enUrl = `${siteOrigin}${localePath(entry.route, 'en')}`;

  return {
    title: { absolute: fullTitle },
    description: entry.description,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'zh-CN': zhUrl,
        en: enUrl,
        'x-default': zhUrl,
      },
      types: {
        'text/markdown': `${siteOrigin}${entry.markdownUrl}`,
      },
    },
    ...buildSocialMetadata(locale, 'humite', 'article', fullTitle, entry.description, canonicalUrl),
    robots: {
      index: true,
      follow: true,
    },
  };
}

export function buildTechArticleJsonLd(entry: CatalogEntry, locale: Locale) {
  return {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: entry.title,
    description: entry.description,
    url: `${siteOrigin}${entry.route}`,
    inLanguage: locale === 'en' ? 'en' : 'zh-CN',
    image: `${siteOrigin}/og/humite-${locale}.png`,
    ...(entry.lastModified ? { dateModified: entry.lastModified } : {}),
    isPartOf: {
      '@type': 'WebSite',
      name: translate('Elexvx 文档', locale),
      url: siteOrigin,
    },
    publisher: {
      '@type': 'Organization',
      name: 'Elexvx',
      url: 'https://www.elexvx.com/',
    },
  };
}

export function buildBreadcrumbJsonLd(
  entry: CatalogEntry,
  locale: Locale,
  module?: ModuleInfo,
) {
  const items: Array<{
    '@type': 'ListItem';
    position: number;
    name: string;
    item: string;
  }> = [
    {
      '@type': 'ListItem',
      position: 1,
      name: translate('Elexvx 文档', locale),
      item: siteOrigin,
    },
  ];

  if (module) {
    items.push({
      '@type': 'ListItem',
      position: 2,
      name: module.name,
      item: `${siteOrigin}${module.route}`,
    });
  }

  items.push({
    '@type': 'ListItem',
    position: items.length + 1,
    name: entry.title,
    item: `${siteOrigin}${entry.route}`,
  });

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items,
  };
}
