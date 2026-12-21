import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import type { Locale } from '@/lib/i18n';
import { translate } from '@/lib/messages';
import { THEME_INIT_SCRIPT } from '@/lib/theme-script';
import { Providers } from '@/components/providers';
import { SiteShell } from '@/components/shell/site-shell';
import { ErrorPage } from '@/components/shell/error-page';
import { StaticRedirect } from '@/components/shell/static-redirect';
import { AnimatedHome } from '@/components/landing/animated-home';
import { ChangelogClient } from '@/components/changelog/changelog-client';
import { FumadocsDocsLayout } from '@/components/docs/fumadocs-doc-shell';
import { renderHumiteDocPage } from '@/components/docs/doc-page';
import { fetchAllProductChangelogs } from '@/lib/github-changelog';
import {
  buildChangelogJsonLd,
  buildChangelogSeoMetadata,
  buildDocMetadata,
  buildHomeJsonLd,
  buildHomeSeoMetadata,
} from '@/lib/seo';
import { getCatalogPages, getModules, humiteSource } from '@/lib/source';
import { notFound } from 'next/navigation';
import { siteOrigin } from '../../../site.config.mjs';

export const sharedViewport: Viewport = {
  themeColor: '#000000',
};

const SITE_ICONS: Metadata['icons'] = {
  icon: [
    { url: '/favicon.svg', type: 'image/svg+xml' },
    { url: '/favicon.png', type: 'image/png' },
  ],
};

export function buildRootLayoutMetadata(locale: Locale): Metadata {
  return {
    metadataBase: new URL(siteOrigin),
    title: translate('Elexvx 开发者文档', locale),
    description: translate('Humite 自托管数字藏书阁的参考文档。', locale),
    icons: SITE_ICONS,
  };
}

export function renderLocalizedRootLayout(locale: Locale, children: ReactNode) {
  const htmlLang = locale === 'en' ? 'en' : 'zh-CN';
  return (
    <html lang={htmlLang} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <link
          rel="preload"
          href="/fonts/source-han-sans.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link rel="sitemap" type="application/xml" title="Sitemap" href="/sitemap.xml" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <Providers locale={locale}>{children}</Providers>
      </body>
    </html>
  );
}

export function renderLocalizedHumiteDocsLayout(locale: Locale, children: ReactNode) {
  return (
    <FumadocsDocsLayout tree={humiteSource.getPageTree(locale)}>
      {children}
    </FumadocsDocsLayout>
  );
}

export function buildHomeMetadata(locale: Locale): Metadata {
  return buildHomeSeoMetadata(locale);
}

export function renderLocalizedHomePage(locale: Locale) {
  const jsonLd = buildHomeJsonLd(locale, getModules(locale));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <SiteShell variant="home">
        <AnimatedHome />
      </SiteShell>
    </>
  );
}

export function buildChangelogMetadata(locale: Locale): Metadata {
  return buildChangelogSeoMetadata(locale);
}

export async function renderLocalizedChangelogPage(locale: Locale) {
  const modules = getModules(locale);
  const snapshots = await fetchAllProductChangelogs(locale);
  const jsonLd = buildChangelogJsonLd(locale, modules);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <SiteShell variant="changelog">
        <ChangelogClient initialSnapshots={snapshots} />
      </SiteShell>
    </>
  );
}

export function buildDocsRedirectMetadata(locale: Locale): Metadata {
  const target = locale === 'en' ? '/en/humite/' : '/humite/';
  return {
    title: { absolute: translate('正在打开文档 · Elexvx 文档', locale) },
    description: translate('Humite 自托管数字藏书阁的参考文档。', locale),
    alternates: {
      canonical: `${siteOrigin}${target}`,
    },
    robots: {
      index: false,
      follow: true,
    },
  };
}

export function renderLocalizedDocsRedirectPage(locale: Locale) {
  const target = locale === 'en' ? '/en/humite/' : '/humite/';
  const heading = translate('正在打开文档', locale);
  const linkLabel = locale === 'en' ? 'Open Humite Docs' : '进入 Humite 文档';
  return (
    <>
      <meta httpEquiv="refresh" content={`0;url=${target}`} />
      <StaticRedirect target={target} heading={heading} linkLabel={linkLabel} />
    </>
  );
}

export function buildNotFoundMetadata(locale: Locale): Metadata {
  return {
    title: { absolute: translate('页面未找到 · Elexvx 文档', locale) },
    description: translate('链接可能已更新。回到项目索引，或搜索你需要的内容。', locale),
    robots: {
      index: false,
      follow: false,
    },
  };
}

export function renderLocalizedNotFoundPage() {
  return (
    <SiteShell variant="missing">
      <ErrorPage />
    </SiteShell>
  );
}

export function getLocalizedHumiteStaticParams(locale: Locale) {
  return humiteSource.getPages(locale).map(page => ({
    slug: page.slugs,
  }));
}

export async function buildLocalizedHumiteMetadata(
  locale: Locale,
  params: Promise<{ slug?: string[] }>,
): Promise<Metadata> {
  const { slug } = await params;
  const targetSlug = !slug || slug.length === 0 ? 'index' : slug.join('/');
  const current = getCatalogPages(locale).find(
    item => item.section === 'humite' && item.slug === targetSlug,
  );
  if (!current) notFound();
  return buildDocMetadata(current, locale);
}

export async function renderLocalizedHumitePage(
  locale: Locale,
  params: Promise<{ slug?: string[] }>,
) {
  const { slug } = await params;
  return renderHumiteDocPage(locale, slug);
}
