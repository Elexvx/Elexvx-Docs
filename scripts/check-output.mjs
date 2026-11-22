import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { siteOrigin } from '../site.config.mjs';

const catalog = JSON.parse(fs.readFileSync('theme/generated/catalog.json', 'utf8'));
const routes = Object.entries(catalog.locales).flatMap(([locale, data]) => ['/', '/docs', ...data.pages.map(p => p.route)].map(route => locale === 'zh' ? route : '/en' + route));
const canonicalRoute = route => route.endsWith('/docs') ? route.slice(0, -5) + '/humite/' : route;
const valid = new Set(routes.map(p => p.replace(/\/$/, '') || '/'));
const issues = [];
for (const route of routes) {
  const stem = route.replace(/^\//, '').replace(/\/$/, '');
  const filename = path.join('dist', stem, 'index.html');
  const html = fs.readFileSync(filename, 'utf8');
  if ((route === '/' || route === '/en/') && (!html.includes('data-devday-banner') || html.includes('class="overview-grid"'))) issues.push('Root must render the standalone animated homepage');
  if (html.includes('class="overview-grid"')) issues.push(route + ': removed overview is still rendered');
  if (route.endsWith('/docs') && !/http-equiv="refresh"/.test(html)) issues.push('/docs must redirect to the default document collection');
  if (!/<h1[\s>]/.test(html)) issues.push(route + ': missing rendered heading');
  if (!/<meta[^>]+name="description"/.test(html)) issues.push(route + ': missing description');
  if (!html.includes('href="' + siteOrigin + canonicalRoute(route) + '"')) issues.push(route + ': missing canonical');
  for (const match of html.matchAll(/href="(\/[^"#?]*)/g)) {
    const href = match[1];
    if (href.startsWith('//') || /\.[\w]+$/.test(href)) continue;
    if (!valid.has(href.replace(/\/$/, '') || '/')) issues.push(route + ': broken local link ' + href);
  }
}
const sitemap = fs.readFileSync('dist/sitemap.xml', 'utf8');
for (const route of routes.filter(route => !route.endsWith('/docs'))) if (!sitemap.includes('<loc>' + siteOrigin + route + '</loc>')) issues.push('Sitemap missing ' + route);
const search = JSON.parse(fs.readFileSync('dist/search-index.json', 'utf8'));
const searchEn = JSON.parse(fs.readFileSync('dist/search-index.en.json', 'utf8'));
if (search.length !== catalog.locales.zh.pages.length) issues.push('Chinese search index is incomplete');
if (searchEn.length !== catalog.locales.en.pages.length) issues.push('English search index is incomplete');
if (issues.length) { console.error([...new Set(issues)].join('\n')); process.exit(1); }
const html = fs.readFileSync('dist/index.html');
console.log(JSON.stringify({ routes: routes.length, documentationPages: catalog.pages.length, modules: catalog.modules.map(m => ({ name: m.name, pages: catalog.pages.filter(p => p.module === m.id).length })), searchRecords: search.length, homeHtmlBytes: html.length, homeHtmlGzipBytes: zlib.gzipSync(html).length, result: 'All HTML, metadata, internal page links, sitemap and search records passed.' }, null, 2));
