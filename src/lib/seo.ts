import type { Metadata } from 'next';
import { siteOrigin } from '../../site.config.mjs';
import { localePath, type Locale } from './i18n';
import { translate } from './messages';
import type { CatalogEntry, ModuleInfo } from './source';

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;
const PUBLISHER_NAME = 'Elexvx';
const PUBLISHER_URL = 'https://www.elexvx.com/';

const DEFAULT_ROBOTS: NonNullable<Metadata['robots']> = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    'max-image-preview': 'large',
    'max-snippet': -1,
    'max-video-preview': -1,
  },
};

function getSiteKeywords(locale: Locale): string[] {
  return locale === 'en'
    ? [
        'Elexvx',
        'Humite',
        'self-hosted digital library',
        'EPUB PDF reader',
        '3D Ming library',
        'developer documentation',
      ]
    : [
        'Elexvx',
        'Humite',
        '书林',
        '自托管数字藏书阁',
        'EPUB PDF 阅读器',
        '三维明式书楼',
        '开发者文档',
      ];
}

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
  articleMeta?: {
    modifiedTime?: string;
    section?: string;
    tags?: string[];
  },
): Pick<Metadata, 'openGraph' | 'twitter' | 'other'> {
  const image = buildOgImage(locale, kind, title);
  const ogLocale = locale === 'en' ? 'en' : 'zh_CN';
  const alternateLocale = locale === 'en' ? ['zh_CN'] : ['en'];

  return {
    openGraph:
      type === 'article'
        ? {
            type: 'article',
            url,
            siteName: translate('Elexvx 文档', locale),
            locale: ogLocale,
            alternateLocale,
            title,
            description,
            images: [image],
            authors: [PUBLISHER_NAME],
            ...(articleMeta?.section ? { section: articleMeta.section } : {}),
            ...(articleMeta?.modifiedTime ? { modifiedTime: articleMeta.modifiedTime } : {}),
            ...(articleMeta?.tags?.length ? { tags: articleMeta.tags } : {}),
          }
        : {
            type: 'website',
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
    keywords: getSiteKeywords(locale),
    authors: [{ name: PUBLISHER_NAME, url: PUBLISHER_URL }],
    creator: PUBLISHER_NAME,
    publisher: PUBLISHER_NAME,
    category: 'Documentation',
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'zh-CN': `${siteOrigin}/`,
        en: `${siteOrigin}/en/`,
        'x-default': `${siteOrigin}/`,
      },
    },
    ...buildSocialMetadata(locale, 'home', 'website', title, description, canonicalUrl),
    robots: DEFAULT_ROBOTS,
  };
}

export function buildChangelogSeoMetadata(locale: Locale): Metadata {
  const title = translate('更新日志 · Elexvx 文档', locale);
  const description = translate(
    '按产品自动同步对应 GitHub 仓库的正式发布与版本演进记录。',
    locale,
  );
  const zhUrl = `${siteOrigin}/changelog/`;
  const enUrl = `${siteOrigin}/en/changelog/`;
  const canonicalUrl = locale === 'en' ? enUrl : zhUrl;

  return {
    title: { absolute: title },
    description,
    keywords: [
      ...getSiteKeywords(locale),
      locale === 'en' ? 'changelog' : '更新日志',
      locale === 'en' ? 'release notes' : '版本发布',
    ],
    authors: [{ name: PUBLISHER_NAME, url: PUBLISHER_URL }],
    creator: PUBLISHER_NAME,
    publisher: PUBLISHER_NAME,
    category: 'Release Notes',
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'zh-CN': zhUrl,
        en: enUrl,
        'x-default': zhUrl,
      },
    },
    ...buildSocialMetadata(locale, 'home', 'website', title, description, canonicalUrl),
    robots: DEFAULT_ROBOTS,
  };
}

export function buildDocMetadata(entry: CatalogEntry, locale: Locale): Metadata {
  const fullTitle = `${entry.title}${translate(' · Elexvx 文档', locale)}`;
  const canonicalUrl = `${siteOrigin}${entry.route}`;
  const zhUrl = `${siteOrigin}${localePath(entry.route, 'zh')}`;
  const enUrl = `${siteOrigin}${localePath(entry.route, 'en')}`;
  const tags = [entry.title, ...getSiteKeywords(locale)];

  return {
    title: { absolute: fullTitle },
    description: entry.description,
    keywords: tags,
    authors: [{ name: PUBLISHER_NAME, url: PUBLISHER_URL }],
    creator: PUBLISHER_NAME,
    publisher: PUBLISHER_NAME,
    category: 'Developer Documentation',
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
    ...buildSocialMetadata(locale, 'humite', 'article', fullTitle, entry.description, canonicalUrl, {
      modifiedTime: entry.lastModified,
      section: 'Humite',
      tags,
    }),
    robots: DEFAULT_ROBOTS,
  };
}

export function buildHomeJsonLd(locale: Locale, modules: ModuleInfo[]) {
  const homeUrl = locale === 'en' ? `${siteOrigin}/en/` : `${siteOrigin}/`;
  const orgId = `${siteOrigin}/#organization`;
  const websiteId = `${siteOrigin}/#website`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': orgId,
        name: PUBLISHER_NAME,
        url: PUBLISHER_URL,
        logo: {
          '@type': 'ImageObject',
          url: `${siteOrigin}/favicon.png`,
        },
      },
      {
        '@type': 'WebSite',
        '@id': websiteId,
        name: translate('Elexvx 文档', locale),
        url: homeUrl,
        inLanguage: locale === 'en' ? 'en' : 'zh-CN',
        availableLanguage: ['zh-CN', 'en'],
        description: translate('Humite 自托管数字藏书阁的参考文档。', locale),
        publisher: { '@id': orgId },
      },
      ...modules.map(mod => ({
        '@type': 'SoftwareApplication',
        '@id': `${siteOrigin}${mod.route}#software`,
        name: mod.name,
        description: mod.description,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Linux, macOS, Windows, Docker',
        url: `${siteOrigin}${mod.route}`,
        ...(mod.repo ? { sameAs: `https://github.com/${mod.repo}` } : {}),
        publisher: { '@id': orgId },
      })),
    ],
  };
}

export function buildTechArticleJsonLd(
  entry: CatalogEntry,
  locale: Locale,
  module?: ModuleInfo,
) {
  const canonicalUrl = `${siteOrigin}${entry.route}`;

  return {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: entry.title,
    description: entry.description,
    url: canonicalUrl,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
    inLanguage: locale === 'en' ? 'en' : 'zh-CN',
    image: `${siteOrigin}/og/humite-${locale}.png`,
    wordCount: entry.words,
    timeRequired: `PT${entry.readMinutes}M`,
    isAccessibleForFree: true,
    keywords: getSiteKeywords(locale).join(', '),
    encoding: {
      '@type': 'MediaObject',
      encodingFormat: 'text/markdown',
      contentUrl: `${siteOrigin}${entry.markdownUrl}`,
    },
    ...(module
      ? {
          about: {
            '@type': 'SoftwareApplication',
            name: module.name,
            url: `${siteOrigin}${module.route}`,
            ...(module.repo ? { sameAs: `https://github.com/${module.repo}` } : {}),
          },
        }
      : {}),
    ...(entry.lastModified ? { dateModified: entry.lastModified } : {}),
    author: {
      '@type': 'Organization',
      name: PUBLISHER_NAME,
      url: PUBLISHER_URL,
    },
    isPartOf: {
      '@type': 'WebSite',
      name: translate('Elexvx 文档', locale),
      url: siteOrigin,
    },
    publisher: {
      '@type': 'Organization',
      name: PUBLISHER_NAME,
      url: PUBLISHER_URL,
      logo: {
        '@type': 'ImageObject',
        url: `${siteOrigin}/favicon.png`,
      },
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

export function buildChangelogJsonLd(locale: Locale, modules: ModuleInfo[]) {
  const pageUrl = `${siteOrigin}${localePath('/changelog/', locale)}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: translate('产品更新日志', locale),
    description: translate(
      '按产品自动同步对应 GitHub 仓库的正式发布与版本演进记录。',
      locale,
    ),
    url: pageUrl,
    inLanguage: locale === 'en' ? 'en' : 'zh-CN',
    isPartOf: {
      '@type': 'WebSite',
      name: translate('Elexvx 文档', locale),
      url: siteOrigin,
    },
    about: modules.map(mod => ({
      '@type': 'SoftwareApplication',
      name: mod.name,
      url: `${siteOrigin}${mod.route}`,
      ...(mod.repo ? { sameAs: `https://github.com/${mod.repo}` } : {}),
    })),
  };
}
