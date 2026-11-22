import fs from 'node:fs';
import path from 'node:path';
import { siteOrigin } from '../site.config.mjs';

const catalog = JSON.parse(fs.readFileSync('theme/generated/catalog.json', 'utf8'));
const routes = Object.entries(catalog.locales).flatMap(([locale, data]) => ['/', '/docs', ...data.pages.map(p => p.route)].map(route => locale === 'zh' ? route : '/en' + route));
const canonicalRoute = route => route.endsWith('/docs') ? route.slice(0, -5) + '/humite/' : route;
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
for (const route of routes) {
  const stem = route === '/' ? '' : route.replace(/^\//, '').replace(/\/$/, '');
  const candidates = stem ? [path.join('dist', stem + '.html'), path.join('dist', stem, 'index.html')] : [path.join('dist', 'index.html')];
  const filename = candidates.find(p => fs.existsSync(p));
  if (!filename) throw new Error('Missing prerendered route: ' + route);
  let html = fs.readFileSync(filename, 'utf8');
  const canonical = siteOrigin + canonicalRoute(route);
  if (!html.includes('rel="canonical"')) html = html.replace('</head>', '<link rel="canonical" href="' + escape(canonical) + '"></head>');
  if (!html.includes('<h1')) throw new Error('Route has no prerendered h1: ' + route);
  fs.writeFileSync(filename, html);
  const cleanFile = path.join('dist', stem, 'index.html');
  if (cleanFile !== filename) {
    fs.mkdirSync(path.dirname(cleanFile), { recursive: true });
    fs.writeFileSync(cleanFile, html);
  }
}
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + routes.filter(route => !route.endsWith('/docs')).map(route => '  <url><loc>' + escape(siteOrigin + route) + '</loc></url>').join('\n') + '\n</urlset>\n';
fs.writeFileSync('dist/sitemap.xml', sitemap);
fs.writeFileSync('dist/robots.txt', 'User-agent: *\nAllow: /\n\nSitemap: ' + siteOrigin + '/sitemap.xml\n');
console.log('Verified prerendered HTML and canonical URLs; generated sitemap for ' + routes.length + ' pages.');
