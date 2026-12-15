import { flattenTree } from 'fumadocs-core/page-tree';
import { loader } from 'fumadocs-core/source';
import { humiteDocs } from 'fumadocs-mdx:collections/server';
import { i18n, localePath, supportedLocales, type Locale } from './i18n';
import { transformHumitePageTree } from './sidebar-tree';
import {
  CHARS_PER_READ_MINUTE,
  UNLISTED_PAGE_SORT_RANK,
  canonicalRoute,
  wideReferenceRoutes,
} from './site-contract.mjs';
export { getModules, type ModuleInfo } from './modules';
export { canonicalRoute, wideReferenceRoutes };

export const humiteSource = loader({
  baseUrl: '/humite',
  source: humiteDocs.toFumadocsSource(),
  i18n,
  pageTree: {
    transformers: [{ root: transformHumitePageTree }],
  },
});

type LoadedDocPage = ReturnType<typeof humiteSource.getPages>[number];

export interface CatalogEntry {
  route: string;
  locale: Locale;
  section: 'humite';
  module: 'humite';
  slug: string;
  title: string;
  description: string;
  words: number;
  readMinutes: number;
  reference: boolean;
  file: string;
  markdownUrl: string;
  lastModified?: string;
}

export interface ExportSearchRecord {
  route: string;
  title: string;
  description: string;
  module: 'humite';
  reference: boolean;
  words: number;
  readMinutes: number;
  file: string;
  content: string;
  lastModified?: string;
}

const normalizeUrl = (value: string) => value.replace(/\/$/, '') || '/';

function stripYamlFrontmatter(raw: string): string {
  const match = raw.match(/^---\s*\r?\n[\s\S]*?\r?\n---\s*\r?\n+/);
  return match ? raw.slice(match[0].length) : raw;
}

function extractStructuredText(page: LoadedDocPage): string {
  const headings = (page.data.structuredData?.headings ?? []).map(item => item.content);
  const contents = (page.data.structuredData?.contents ?? []).map(item => item.content);
  const joined = [...headings, ...contents].join('\n').trim();
  return joined || page.data.description || page.data.title || '';
}

function getOrderedSectionPages(locale: Locale): LoadedDocPage[] {
  const humitePages = humiteSource.getPages(locale);
  const tree = humiteSource.getPageTree(locale);
  const orderedUrls = flattenTree(tree.children).map(item => normalizeUrl(item.url));
  const rankByUrl = new Map(orderedUrls.map((url, idx) => [url, idx]));
  const rankHumite = (pageUrl: string) =>
    rankByUrl.get(normalizeUrl(pageUrl)) ?? UNLISTED_PAGE_SORT_RANK;

  return [...humitePages].sort(
    (a, b) => rankHumite(a.url) - rankHumite(b.url) || a.path.localeCompare(b.path),
  );
}

function buildCatalogRecord(
  page: LoadedDocPage,
  locale: Locale,
): { entry: CatalogEntry; search: ExportSearchRecord } {
  const slug = page.slugs.length === 0 ? 'index' : page.slugs.join('/');
  const baseRoute = slug === 'index' ? '/humite/' : `/humite/${slug}`;
  const route = localePath(baseRoute, locale);
  const relPath = page.path.replace(new RegExp(`^${locale}/`), '');
  const file = `humite/${relPath}`;
  const markdownRelPath = file.replace(/\.mdx?$/, '.md');
  const content = extractStructuredText(page);
  const words = Math.max(1, content.length);
  const readMinutes = Math.max(1, Math.ceil(words / CHARS_PER_READ_MINUTE));
  const title = page.data.title ?? slug;
  const description = page.data.description ?? title;
  const reference = wideReferenceRoutes.has(baseRoute);
  const lastModified =
    page.data.lastModified instanceof Date
      ? page.data.lastModified.toISOString()
      : typeof page.data.lastModified === 'string'
        ? page.data.lastModified
        : undefined;

  const entry: CatalogEntry = {
    route,
    locale,
    section: 'humite',
    module: 'humite',
    slug,
    title,
    description,
    words,
    readMinutes,
    reference,
    file,
    markdownUrl: `/markdown/${locale}/${markdownRelPath}`,
    ...(lastModified ? { lastModified } : {}),
  };

  const search: ExportSearchRecord = {
    route,
    title,
    description,
    module: 'humite',
    reference,
    words,
    readMinutes,
    file,
    content,
    ...(lastModified ? { lastModified } : {}),
  };

  return { entry, search };
}

export function getCatalogPages(locale: Locale): CatalogEntry[] {
  return getOrderedSectionPages(locale).map(page => buildCatalogRecord(page, locale).entry);
}

export function getLocaleSearchRecords(locale: Locale): ExportSearchRecord[] {
  return getOrderedSectionPages(locale).map(page => buildCatalogRecord(page, locale).search);
}

export function getAllMarkdownStaticParams(): Array<{ locale: Locale; slug: string[] }> {
  const params: Array<{ locale: Locale; slug: string[] }> = [];
  for (const locale of supportedLocales) {
    for (const page of getOrderedSectionPages(locale)) {
      const slug = page.slugs.length === 0 ? 'index' : page.slugs.join('/');
      params.push({ locale, slug: ['humite', `${slug}.md`] });
    }
  }
  return params;
}

export async function getPageRawMarkdown(
  locale: string,
  slugSegments: string[],
): Promise<string | null> {
  if (locale !== 'zh' && locale !== 'en') return null;
  if (!Array.isArray(slugSegments) || slugSegments.length < 2) return null;
  if (slugSegments[0] !== 'humite') return null;

  const last = slugSegments[slugSegments.length - 1];
  if (!last.endsWith('.md')) return null;

  const rawSlugs = slugSegments.slice(1).map((part, idx, arr) =>
    idx === arr.length - 1 ? part.slice(0, -3) : part,
  );
  const lookupSlugs = rawSlugs.length === 1 && rawSlugs[0] === 'index' ? [] : rawSlugs;
  const page = humiteSource.getPage(lookupSlugs, locale);

  if (!page) return null;

  const rawText = await page.data.getText('raw');
  const body = stripYamlFrontmatter(rawText).trimStart();
  if (body.startsWith('# ')) {
    return body;
  }
  return `# ${page.data.title}\n\n${body}`;
}
