import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { siteOrigin } from '../site.config.mjs';
import { modulesEn, modulesZh, supportedLocales } from '../src/lib/site-contract.mjs';
import { canonicalRoute, getCatalogRoutes } from './sitemap.mjs';

const cwd = process.cwd();
const distDir = path.join(cwd, 'dist');

function collectExpectedMarkdownPaths(locale) {
  const expected = [];
  const dir = path.join(cwd, 'content', 'humite', locale);
  if (!fs.existsSync(dir)) return expected;
  for (const name of fs.readdirSync(dir)) {
    if (!/\.mdx?$/.test(name)) continue;
    const mdName = name.replace(/\.mdx?$/, '.md');
    expected.push(path.join('humite', mdName));
  }
  return expected.sort();
}

const expectedMdByLocale = {
  zh: collectExpectedMarkdownPaths('zh'),
  en: collectExpectedMarkdownPaths('en'),
};

const search = JSON.parse(
  fs.readFileSync(path.join(distDir, 'search-index.json'), 'utf8'),
);
const searchEn = JSON.parse(
  fs.readFileSync(path.join(distDir, 'search-index.en.json'), 'utf8'),
);

const catalog = {
  modules: modulesZh,
  pages: search,
  total: search.length,
  locales: {
    zh: { modules: modulesZh, pages: search },
    en: { modules: modulesEn, pages: searchEn },
  },
};

const routes = getCatalogRoutes(catalog);
const valid = new Set(routes.map(p => p.replace(/\/$/, '') || '/'));
const issues = [];
const routeIds = new Map();
const routeH1Titles = new Map();
const fragmentChecks = [];

function decodeHtmlEntities(value) {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&#x27;', "'")
    .replaceAll('&nbsp;', ' ');
}

function stripCodeFences(markdown) {
  return markdown.replace(/```[\s\S]*?```/g, '');
}

function collectHtmlIds(html) {
  const ids = new Set();
  for (const match of html.matchAll(/\bid="([^"]+)"/g)) {
    ids.add(match[1]);
  }
  return ids;
}

function checkLocalLinksAndImages(sourceLabel, routeKey, html) {
  for (const match of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
    const href = match[1];
    if (
      href.startsWith('mailto:') ||
      href.startsWith('tel:') ||
      href.startsWith('javascript:') ||
      /^(?:https?:)?\/\//i.test(href)
    ) {
      continue;
    }
    if (href.startsWith('#')) {
      const frag = href.slice(1);
      if (frag && routeKey) {
        fragmentChecks.push({ source: sourceLabel, targetRoute: routeKey, fragment: frag, rawHref: href });
      }
      continue;
    }
    if (!href.startsWith('/')) {
      issues.push(sourceLabel + ': unresolved relative link ' + href);
      continue;
    }
    const [withoutHash, rawFragment] = href.split('#');
    const cleanHref = withoutHash.split('?')[0];
    if (/\.[\w]+$/.test(cleanHref)) {
      const targetFile = path.join(distDir, cleanHref.replace(/^\//, ''));
      if (!fs.existsSync(targetFile)) {
        issues.push(sourceLabel + ': missing local file target ' + href);
      }
      continue;
    }
    const targetKey = cleanHref.replace(/\/$/, '') || '/';
    if (!valid.has(targetKey)) {
      issues.push(sourceLabel + ': broken local link ' + href);
      continue;
    }
    if (rawFragment) {
      fragmentChecks.push({ source: sourceLabel, targetRoute: targetKey, fragment: rawFragment, rawHref: href });
    }
  }

  for (const match of html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)) {
    const src = match[1];
    if (!src.startsWith('/') || src.startsWith('//')) continue;
    const cleanSrc = src.split(/[?#]/)[0];
    const targetImg = path.join(distDir, cleanSrc.replace(/^\//, ''));
    if (!fs.existsSync(targetImg)) {
      issues.push(sourceLabel + ': missing local image ' + src);
    }
  }
}

for (const route of routes) {
  const stem = route.replace(/^\//, '').replace(/\/$/, '');
  const filename = path.join(distDir, stem, 'index.html');
  if (!fs.existsSync(filename)) {
    issues.push(route + ': missing HTML output ' + filename);
    continue;
  }

  const html = fs.readFileSync(filename, 'utf8');
  const routeKey = route.replace(/\/$/, '') || '/';
  routeIds.set(routeKey, collectHtmlIds(html));

  if (
    (route === '/' || route === '/en/') &&
    (!html.includes('data-devday-banner') || html.includes('class="overview-grid"'))
  ) {
    issues.push('Root must render the standalone animated homepage: ' + route);
  }
  if (html.includes('class="overview-grid"')) {
    issues.push(route + ': removed overview is still rendered');
  }
  if (route.endsWith('/docs')) {
    const expectedTarget = route === '/en/docs' ? '/en/humite/' : '/humite/';
    const hasExactRefresh = new RegExp(
      `<meta[^>]+(?:http-equiv="refresh"[^>]+content="0;url=${expectedTarget}"|content="0;url=${expectedTarget}"[^>]+http-equiv="refresh")`,
      'i',
    ).test(html);
    if (!hasExactRefresh) {
      issues.push(`/docs must redirect to ${expectedTarget}: ${route}`);
    }
  }

  const h1Matches = html.match(/<h1[\s>]/g) || [];
  if (h1Matches.length === 0) {
    issues.push(route + ': missing rendered heading');
  } else if (!route.endsWith('/docs') && h1Matches.length !== 1) {
    issues.push(route + ': expected exactly 1 <h1>, found ' + h1Matches.length);
  }
  const h1TextMatch = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
  const h1Text = h1TextMatch
    ? decodeHtmlEntities(h1TextMatch[1].replace(/<[^>]+>/g, '')).trim()
    : '';
  if (h1TextMatch && !h1Text) {
    issues.push(route + ': empty <h1> heading text');
  } else if (h1Text) {
    routeH1Titles.set(routeKey, h1Text);
  }

  const hasDescription =
    /<meta[^>]+name="description"[^>]+content="([^"]+)"/.test(html) ||
    /<meta[^>]+content="([^"]+)"[^>]+name="description"/.test(html);
  if (!hasDescription) {
    issues.push(route + ': missing description');
  }

  const expectedCanonical = siteOrigin + canonicalRoute(route);
  const expectedCanonicalAlt = expectedCanonical.endsWith('/')
    ? expectedCanonical.slice(0, -1)
    : expectedCanonical + '/';
  const hasCanonical =
    html.includes('href="' + expectedCanonical + '"') ||
    html.includes('href="' + expectedCanonicalAlt + '"');
  if (!hasCanonical) {
    issues.push(route + ': missing canonical ' + expectedCanonical);
  }

  if (!route.endsWith('/docs')) {
    if (!html.includes('hrefLang="zh-CN"') && !html.includes('hreflang="zh-CN"')) {
      issues.push(route + ': missing hreflang="zh-CN"');
    }
    if (!html.includes('hrefLang="en"') && !html.includes('hreflang="en"')) {
      issues.push(route + ': missing hreflang="en"');
    }
    if (!/rel=["']sitemap["']/i.test(html)) {
      issues.push(route + ': missing <link rel="sitemap">');
    }
    if (!/property=["']og:site_name["']/i.test(html)) {
      issues.push(route + ': missing og:site_name');
    }
    if (!/property=["']og:image["']/i.test(html)) {
      issues.push(route + ': missing og:image');
    }
    if (!/name=["']twitter:card["'][^>]+content=["']summary_large_image["']/i.test(html) &&
        !/content=["']summary_large_image["'][^>]+name=["']twitter:card["']/i.test(html)) {
      issues.push(route + ': missing twitter:card summary_large_image');
    }
    if (!/name=["']twitter:image["']/i.test(html)) {
      issues.push(route + ': missing twitter:image');
    }
    if (route.includes('/humite') && !/type=["']text\/markdown["']/i.test(html)) {
      issues.push(route + ': missing <link rel="alternate" type="text/markdown">');
    }
  }

  checkLocalLinksAndImages(route, routeKey, html);

  if (/llms(?:-full)?(?:\.en)?\.txt|Markdown 索引|Markdown index/.test(html)) {
    issues.push(route + ': removed llms index link is still rendered');
  }

  const articleMatch = html.match(/<article\b[\s\S]*?<\/article>/);
  if (articleMatch && /<div><\/div>/.test(articleMatch[0])) {
    issues.push(route + ': leaked empty <div></div> inside <article> (unhandled directive)');
  }
  if (/\[\\?"\$\\?",\\?"div\\?",null,\{\}\]/.test(html)) {
    issues.push(route + ': leaked empty RSC div payload ["$","div",null,{}] (unhandled directive)');
  }
}

for (const check of fragmentChecks) {
  if (check.targetRoute === '/docs' || check.targetRoute === '/en/docs') continue;
  const ids = routeIds.get(check.targetRoute);
  if (!ids) continue;
  let decoded = check.fragment;
  try {
    decoded = decodeURIComponent(check.fragment);
  } catch {
    /* Keep literal fragment if malformed. */
  }
  if (!ids.has(decoded) && !ids.has(check.fragment)) {
    issues.push(`${check.source}: broken fragment link ${check.rawHref} (missing #${decoded} on ${check.targetRoute})`);
  }
}

const notFoundPath = path.join(distDir, '404.html');
if (!fs.existsSync(notFoundPath)) {
  issues.push('Missing dist/404.html');
} else {
  const html404 = fs.readFileSync(notFoundPath, 'utf8');
  if (!html404.includes('404')) {
    issues.push('dist/404.html: missing 404 marker');
  }
  const h1Matches404 = html404.match(/<h1[\s>]/g) || [];
  if (h1Matches404.length !== 1) {
    issues.push('dist/404.html: expected exactly 1 <h1>, found ' + h1Matches404.length);
  }
  const h1Text404 = html404.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
  if (h1Text404 && !h1Text404[1].replace(/<[^>]+>/g, '').trim()) {
    issues.push('dist/404.html: empty <h1> heading text');
  }
  if (!/noindex/i.test(html404)) {
    issues.push('dist/404.html: missing noindex robots directive');
  }
  if (html404.includes('class="overview-grid"')) {
    issues.push('dist/404.html: removed overview is still rendered');
  }
  if (/llms(?:-full)?(?:\.en)?\.txt|Markdown 索引|Markdown index/.test(html404)) {
    issues.push('dist/404.html: removed llms index link is still rendered');
  }
  checkLocalLinksAndImages('dist/404.html', null, html404);
}

for (const legacyFile of [
  'llms.txt',
  'llms-full.txt',
  'llms.en.txt',
  'llms-full.en.txt',
]) {
  if (fs.existsSync(path.join(distDir, legacyFile))) {
    issues.push('Removed index file still present in dist: ' + legacyFile);
  }
}

const sitemapPath = path.join(distDir, 'sitemap.xml');
if (!fs.existsSync(sitemapPath)) {
  issues.push('Missing dist/sitemap.xml');
} else {
  const sitemap = fs.readFileSync(sitemapPath, 'utf8');
  const expectedSitemapRoutes = routes.filter(route => !route.endsWith('/docs'));
  const locCount = (sitemap.match(/<loc>/g) || []).length;
  if (locCount !== expectedSitemapRoutes.length) {
    issues.push(
      `Sitemap URL count mismatch: expected ${expectedSitemapRoutes.length}, found ${locCount}`,
    );
  }
  for (const route of expectedSitemapRoutes) {
    if (!sitemap.includes('<loc>' + siteOrigin + route + '</loc>')) {
      issues.push('Sitemap missing ' + route);
    }
  }
}

const robotsPath = path.join(distDir, 'robots.txt');
if (!fs.existsSync(robotsPath)) {
  issues.push('Missing dist/robots.txt');
} else {
  const robots = fs.readFileSync(robotsPath, 'utf8');
  if (!robots.includes(siteOrigin + '/sitemap.xml')) {
    issues.push('robots.txt missing sitemap directive');
  }
}

if (!Array.isArray(search) || search.length !== expectedMdByLocale.zh.length) {
  issues.push('Chinese search index is incomplete');
}
if (!Array.isArray(searchEn) || searchEn.length !== expectedMdByLocale.en.length) {
  issues.push('English search index is incomplete');
}
for (const [label, records] of [
  ['search-index.json', search],
  ['search-index.en.json', searchEn],
]) {
  if (!Array.isArray(records)) continue;
  records.forEach((record, index) => {
    for (const field of ['route', 'title', 'content', 'module']) {
      if (typeof record?.[field] !== 'string' || !record[field].trim()) {
        issues.push(`${label}[${index}]: missing non-empty "${field}"`);
      }
    }
    if (typeof record?.route === 'string' && record.route.trim()) {
      const routeKey = record.route.replace(/\/$/, '') || '/';
      if (!valid.has(routeKey)) {
        issues.push(`${label}[${index}]: route "${record.route}" is not in valid routes`);
      } else {
        const renderedH1 = routeH1Titles.get(routeKey);
        if (renderedH1 && record.title.trim() !== renderedH1) {
          issues.push(
            `${label}[${index}]: sidebar/catalog title "${record.title.trim()}" !== rendered <h1> "${renderedH1}" on ${routeKey}`,
          );
        }
      }
    }
  });
}

const apiSearchPath = path.join(distDir, 'api', 'search');
if (!fs.existsSync(apiSearchPath)) {
  issues.push('Missing dist/api/search static endpoint');
} else {
  try {
    const apiSearch = JSON.parse(fs.readFileSync(apiSearchPath, 'utf8'));
    if (!Array.isArray(apiSearch?.internalDocumentIDStore?.internalIdToId) || apiSearch.internalDocumentIDStore.internalIdToId.length === 0) {
      issues.push('dist/api/search JSON missing internalDocumentIDStore records');
    }
  } catch (err) {
    issues.push(`Invalid JSON in dist/api/search: ${err instanceof Error ? err.message : String(err)}`);
  }
}

for (const locale of supportedLocales) {
  for (const relMdPath of expectedMdByLocale[locale]) {
    const mdPath = path.join(distDir, 'markdown', locale, relMdPath);
    if (!fs.existsSync(mdPath)) {
      issues.push(`Missing raw markdown export: ${mdPath}`);
      continue;
    }
    const content = fs.readFileSync(mdPath, 'utf8');
    if (!content.trim()) {
      issues.push(`Empty raw markdown export: ${mdPath}`);
    }
    if (/@rspress\/core/.test(stripCodeFences(content))) {
      issues.push(`Legacy @rspress/core reference in ${mdPath}`);
    }
  }
}

if (issues.length) {
  console.error([...new Set(issues)].join('\n'));
  process.exit(1);
}

const homeHtml = fs.readFileSync(path.join(distDir, 'index.html'));
console.log(
  JSON.stringify(
    {
      routes: routes.length,
      documentationPages: catalog.pages.length,
      modules: catalog.modules.map(m => ({
        name: m.name,
        pages: catalog.pages.filter(p => p.module === m.id).length,
      })),
      searchRecords: search.length,
      rawMarkdownFiles: expectedMdByLocale.zh.length + expectedMdByLocale.en.length,
      sitemapUrls: routes.filter(r => !r.endsWith('/docs')).length,
      homeHtmlBytes: homeHtml.length,
      homeHtmlGzipBytes: zlib.gzipSync(homeHtml).length,
      result:
        'All HTML, metadata, internal page links, images, raw markdown, sitemap and search records passed.',
    },
    null,
    2,
  ),
);
