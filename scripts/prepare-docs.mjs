import fs from 'node:fs';
import path from 'node:path';

const cwd = process.cwd();
// Other two modules (vocabulary / Слово, framework / Lumira) are temporarily hidden while their docs are removed.
const modules = [
  { id: 'humite', name: 'Humite', number: '01', label: '自托管数字藏书阁', en: 'SELF-HOSTING', description: '在自己的服务器管理藏书、双引擎精读、三维书楼漫游、文钞采集与加密秘阁。', repo: 'johntao2004/Silvae', tags: ['电子书库', '观文藏阁', '文钞与秘阁'] }
];
const priority = [
  'index', 'overview', 'getting-started', 'user-guide',
  'catalog-and-upload', 'reader-and-notes', 'discovery-and-ming-library', 'articles-and-vault',
  'administration', 'deployment', 'configuration', 'operations', 'upgrading', 'troubleshooting',
  'architecture', 'data-and-routes', 'development',
  'api', 'api-endpoints', 'permissions',
  'qa-checklist', 'release-verification', 'clean-code-audit', 'screenshot-credits'
];
function scalar(text, key) {
  const match = text.match(new RegExp('^' + key + ':\\s*(.+)$', 'm'));
  return match ? match[1].trim().replace(/^["']|["']$/g, '') : '';
}
function plain(text) {
  return text.replace(/\x60{3}[^\n]*\n/g, '\n').replace(/\x60{3}/g, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]*>/g, ' ').replace(/[#*|>]/g, ' ')
    .replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}
function collectLocale(locale, sourceRoot, moduleSet) {
  const pages = [];
  const search = [];
  const markdownBlocks = [];
  function walk(dir, moduleId) {
    if (!fs.existsSync(dir)) return;
    let ordered = [];
    try { ordered = JSON.parse(fs.readFileSync(path.join(dir, '_meta.json'), 'utf8')).map(v => typeof v === 'string' ? v : v.name).filter(Boolean); } catch {}
    const rank = name => {
      const slug = name.replace(/\.mdx?$/, '');
      const custom = ordered.indexOf(slug);
      return custom >= 0 ? custom : 100 + (priority.indexOf(slug) >= 0 ? priority.indexOf(slug) : 100);
    };
    const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name));
    for (const entry of entries) {
      const absolute = path.join(dir, entry.name);
      if (entry.isDirectory()) { walk(absolute, moduleId); continue; }
      if (!/\.mdx?$/.test(entry.name) || entry.name.startsWith('_')) continue;
      const raw = fs.readFileSync(absolute, 'utf8');
      const fm = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n/);
      const body = fm ? raw.slice(fm[0].length) : raw;
      const relative = path.relative(sourceRoot, absolute).replaceAll('\\', '/');
      const route = '/' + relative.replace(/\.mdx?$/, '').replace(/(^|\/)index$/, '$1');
      const title = scalar(fm?.[1] || '', 'title') || body.match(/^#\s+(.+)$/m)?.[1] || entry.name;
      const description = scalar(fm?.[1] || '', 'description') || plain(body).split('\n').find(l => l.length > 30)?.slice(0, 160) || title;
      const content = plain(body);
      const page = { route, title: plain(title), description, module: moduleId, reference: relative.includes('/reference/'), words: content.length, readMinutes: Math.max(1, Math.ceil(content.length / 550)), file: relative };
      pages.push(page); search.push({ ...page, content });
      const mdPath = path.join(cwd, 'docs/public/markdown', locale, relative.replace(/\.mdx?$/, '.md'));
      fs.mkdirSync(path.dirname(mdPath), { recursive: true }); fs.writeFileSync(mdPath, body);
      markdownBlocks.push('# ' + page.title + '\n\nPath: ' + (locale === 'zh' ? route : '/' + locale + route) + '\n\n' + body);
    }
  }
  for (const module of moduleSet) walk(path.join(sourceRoot, module.id), module.id);
  for (const guideFile of ['guide.md', 'markdown.mdx']) {
    const guide = path.join(sourceRoot, guideFile);
    if (fs.existsSync(guide)) {
      const raw = fs.readFileSync(guide, 'utf8'); const fm = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n/); const body = raw.slice(fm?.[0].length || 0);
      const page = { route: '/' + guideFile.replace(/\.mdx?$/, ''), title: scalar(fm?.[1] || '', 'title'), description: scalar(fm?.[1] || '', 'description'), module: 'guide', reference: false, words: plain(body).length, readMinutes: Math.ceil(plain(body).length / 550), file: guideFile };
      pages.push(page); search.push({ ...page, content: plain(body) });
      fs.mkdirSync(path.join(cwd, 'docs/public/markdown', locale), { recursive: true }); fs.writeFileSync(path.join(cwd, 'docs/public/markdown', locale, guideFile.replace(/\.mdx?$/, '.md')), body);
      markdownBlocks.push('# ' + page.title + '\n\nPath: ' + (locale === 'zh' ? page.route : '/' + locale + page.route) + '\n\n' + body);
    }
  }
  return { pages, search, markdownBlocks };
}
fs.rmSync(path.join(cwd, 'docs/public/markdown'), { recursive: true, force: true });
const enModules = modules.map(m => ({
  ...m,
  label: ({ humite: 'Self-hosted digital library' })[m.id] || m.label,
  description: ({ humite: 'Manage books, read in dual EPUB/PDF engines, roam the 3D Ming library, clip articles, and protect private works on your own server.' })[m.id] || m.description,
}));
const zh = collectLocale('zh', path.join(cwd, 'docs'), modules);
const en = collectLocale('en', path.join(cwd, 'docs', 'en'), enModules);
fs.mkdirSync(path.join(cwd, 'theme/generated'), { recursive: true });
fs.mkdirSync(path.join(cwd, 'docs/public'), { recursive: true });
const catalog = { modules, pages: zh.pages, total: zh.pages.length, locales: { zh: { modules, pages: zh.pages }, en: { modules: enModules, pages: en.pages } } };
fs.writeFileSync(path.join(cwd, 'theme/generated/catalog.json'), JSON.stringify(catalog));
fs.writeFileSync(path.join(cwd, 'docs/public/search-index.json'), JSON.stringify(zh.search));
fs.writeFileSync(path.join(cwd, 'docs/public/search-index.en.json'), JSON.stringify(en.search));
fs.writeFileSync(path.join(cwd, 'docs/public/llms.txt'), '# Elexvx 文档\n\n' + modules.map(m => m.name).join('、') + ' 的参考文档。\n\n' + zh.pages.map(p => '- [' + p.title + '](/markdown/zh/' + p.file.replace(/\.mdx?$/, '.md') + '): ' + p.description).join('\n'));
fs.writeFileSync(path.join(cwd, 'docs/public/llms-full.txt'), zh.markdownBlocks.join('\n\n---\n\n'));
fs.writeFileSync(path.join(cwd, 'docs/public/llms.en.txt'), '# Elexvx Docs\n\nReference documentation for ' + enModules.map(m => m.name).join(', ') + '.\n\n' + en.pages.map(p => '- [' + p.title + '](/markdown/en/' + p.file.replace(/\.mdx?$/, '.md') + '): ' + p.description).join('\n'));
fs.writeFileSync(path.join(cwd, 'docs/public/llms-full.en.txt'), en.markdownBlocks.join('\n\n---\n\n'));
console.log('Prepared ' + zh.pages.length + ' Chinese and ' + en.pages.length + ' English documentation pages across ' + modules.length + ' modules.');
