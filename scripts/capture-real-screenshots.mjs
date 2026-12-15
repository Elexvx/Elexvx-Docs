#!/usr/bin/env node
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const docsRoot = path.resolve(__dirname, '..');
const demoDistDir = path.join(docsRoot, '.cache', 'humite-demo-dist');
const outDir = path.join(docsRoot, 'public', 'humite-assets', 'screenshots');
const humiteRoot = path.join(os.homedir(), 'Documents', 'GitHub', 'Humite');
const rolePermsPath = path.join(humiteRoot, 'apps', 'server', 'src', 'main', 'resources', 'role-permissions.json');

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--url' && argv[i + 1]) args.url = argv[++i].replace(/\/+$/, '');
    else if (argv[i] === '--user' && argv[i + 1]) args.user = argv[++i];
    else if (argv[i] === '--pass' && argv[i + 1]) args.pass = argv[++i];
    else if (argv[i] === '--no-build') args.noBuild = true;
  }
  return args;
}

function candidateHomes() {
  return [...new Set([os.homedir(), path.resolve(docsRoot, '..', '..', '..')])];
}

function loadPuppeteer() {
  const req = createRequire(import.meta.url);
  const candidates = ['puppeteer-core', 'puppeteer'];
  for (const home of candidateHomes()) {
    const npxRoot = path.join(home, '.npm', '_npx');
    if (fs.existsSync(npxRoot)) {
      for (const entry of fs.readdirSync(npxRoot)) {
        const p = path.join(npxRoot, entry, 'node_modules', 'puppeteer-core');
        if (fs.existsSync(p)) candidates.unshift(p);
      }
    }
  }
  for (const mod of candidates) {
    try {
      return req(mod);
    } catch {
      // try next
    }
  }
  throw new Error('puppeteer-core not found. Install it once via: npx -y puppeteer-core --version');
}

function findChromeExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  ].filter(Boolean);
  for (const home of candidateHomes()) {
    const pupCache = path.join(home, '.cache', 'puppeteer', 'chrome-headless-shell');
    if (fs.existsSync(pupCache)) {
      for (const ver of fs.readdirSync(pupCache)) {
        const bin = path.join(pupCache, ver, 'chrome-headless-shell-mac-arm64', 'chrome-headless-shell');
        if (fs.existsSync(bin)) candidates.push(bin);
      }
    }
    const chromeCache = path.join(home, '.cache', 'puppeteer', 'chrome');
    if (fs.existsSync(chromeCache)) {
      for (const ver of fs.readdirSync(chromeCache)) {
        const bin = path.join(chromeCache, ver, 'chrome-mac-arm64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing');
        if (fs.existsSync(bin)) candidates.push(bin);
      }
    }
  }
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('No Chrome/Chromium executable found. Set CHROME_PATH or install Google Chrome.');
}

const MIME = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.json': 'application/json; charset=utf-8',
});

function loadPermissionCodes() {
  try {
    const raw = JSON.parse(fs.readFileSync(rolePermsPath, 'utf8'));
    if (Array.isArray(raw)) return raw.map((x) => x.code || x.id || x);
    if (Array.isArray(raw.permissions)) return raw.permissions.map((x) => x.code || x.id || x);
    if (Array.isArray(raw.definitions)) return raw.definitions.map((x) => x.code || x.id || x);
  } catch {
    // fallback
  }
  return ['catalog.read', 'catalog.upload', 'catalog.edit', 'catalog.delete', 'book.download', 'booklist.manage', 'article.manage', 'vault.use', 'knowledge.read', 'knowledge.generate', 'settings.manage'];
}

function resolveSafeDemoFile(rootDir, rawPathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(rawPathname);
  } catch {
    return { errorStatus: 400 };
  }
  if (decoded.includes('\0') || decoded.split(/[/\\]/).includes('..')) {
    return { errorStatus: 403 };
  }
  const resolvedRoot = path.resolve(rootDir);
  const relativeTarget = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  let candidate = path.resolve(resolvedRoot, relativeTarget);
  if (candidate !== resolvedRoot && !candidate.startsWith(resolvedRoot + path.sep)) {
    return { errorStatus: 403 };
  }
  if (!fs.existsSync(candidate) || fs.statSync(candidate).isDirectory()) {
    candidate = path.join(resolvedRoot, 'index.html');
  }
  return { filePath: candidate };
}

function startLocalDemoServer(state) {
  const server = http.createServer((req, res) => {
    const urlObj = new URL(req.url || '/', 'http://localhost');
    const pathname = urlObj.pathname;

    if (pathname.startsWith('/api/v1/')) {
      const apiPath = pathname.slice('/api/v1'.length);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      const send = (obj, status = 200) => {
        res.writeHead(status);
        res.end(JSON.stringify(obj));
      };

      if (apiPath === '/auth/csrf') return send({ token: 'local-csrf', headerName: 'X-XSRF-TOKEN' });
      if (apiPath === '/auth/setup-status') return send({ initialized: state.setupInitialized });
      if (apiPath === '/auth/registration-status') return send({ registrationEnabled: true });
      if (apiPath === '/auth/permissions') return send({ permissions: state.allPerms });
      if (apiPath === '/role-permissions') {
        return send({ revision: 1, roles: { ADMIN: state.allPerms.slice(0, 46), MEMBER: state.allPerms.slice(0, 22) } });
      }
      if (apiPath === '/role-permissions/definitions') {
        try {
          const raw = JSON.parse(fs.readFileSync(rolePermsPath, 'utf8'));
          return send({ items: raw.permissions || raw.definitions || raw });
        } catch {
          return send({ items: [] });
        }
      }
      if (apiPath === '/users/security-settings') return send({ registrationEnabled: true });
      if (apiPath === '/users/vault-policy') return send({ enabled: true, configured: true, revision: 1 });
      if (apiPath === '/users/login-logs') {
        return send({
          total: 2,
          items: [
            { id: 'log-1', actorId: 'user-owner', subjectId: 'owner', outcome: 'SUCCEEDED', ip: 'localhost', occurredAt: '2026-11-26T08:15:00Z' },
            { id: 'log-2', actorId: 'user-admin', subjectId: 'curator', outcome: 'SUCCEEDED', ip: 'localhost', occurredAt: '2026-11-25T21:40:00Z' },
          ],
        });
      }
      if (apiPath === '/mail/settings') {
        return send({ enabled: false, host: '', port: 465, security: 'TLS', username: '', password: '', sender: '', publicUrl: '', passwordConfigured: false });
      }
      if (apiPath === '/auth/recovery-email') return send({ email: '' });
      if (apiPath === '/library-roots/content-storage') {
        return send([
          { id: 'articles', kind: 'ARTICLES', label: '文章存储', path: '/var/lib/humite/content/articles', status: 'WRITABLE', freeBytes: 412_000_000_000, scannedAt: '2026-11-26T08:00:00Z' },
          { id: 'vault', kind: 'VAULT', label: '加密书库', path: '/var/lib/humite/content/vault', status: 'WRITABLE', freeBytes: 412_000_000_000, scannedAt: '2026-11-26T08:00:00Z' },
        ]);
      }
      if (apiPath === '/book-uploads' || apiPath === '/book-uploads/upload-demo-1') {
        const draftObj = {
          id: 'upload-demo-1',
          status: 'READY_FOR_REVIEW',
          originalFilename: '山川与灯火_精校版.epub',
          format: 'EPUB',
          sizeBytes: 6_420_118,
          libraryRootId: 'root-main',
          createdAt: '2026-11-26T07:50:00Z',
          draft: {
            title: '山川与灯火',
            subtitle: '徒步与山野纪行',
            authors: ['顾远'],
            translators: [],
            language: 'zh-CN',
            publisher: '书林典藏',
            publishedDate: '2026',
            isbn: '9787532700011',
            description: '一趟徒步，一盏孤灯，照见人心的来路与归途。',
            series: '灯火集',
            tags: ['文学', '山野', '收藏'],
            subjectCodes: ['FBA', 'WTL'],
            publiclyVisible: true,
          },
          coverUrl: '/covers/mountains-autumn.jpg',
          candidates: [
            {
              id: 'cand-1',
              providerId: 'OPEN_LIBRARY',
              providerLabel: 'Open Library',
              title: '山川与灯火',
              authors: ['顾远'],
              publisher: '书林典藏',
              publishedDate: '2026',
              isbn: '9787532700011',
              description: '一趟徒步，一盏孤灯，照见人心的来路与归途。',
              coverUrl: '/covers/mountains-autumn.jpg',
            },
          ],
        };
        return send(apiPath === '/book-uploads' ? { items: [draftObj] } : draftObj);
      }
      if (apiPath === '/articles') {
        return send({
          items: [
            { id: 'art-1', title: '深读时代的个人藏书与笔记方法论', author: '林栖迟', sourceSite: '书林专栏', sourceUrl: '', excerpt: '在信息碎片化的时代，建立一座离线、可控、可检索的个人文章与电子书知识库。', sharedWithLibrary: true, ownedByViewer: true, readingMinutes: 8, createdAt: '2026-11-25T10:00:00Z', updatedAt: '2026-11-25T10:00:00Z' },
            { id: 'art-2', title: '明代藏书楼建筑形制与古典园林空间', author: '苏与白', sourceSite: '营造笔记', sourceUrl: '', excerpt: '从天一阁到重檐歇山两层木构，探访明式藏书阁的采光、防潮与轴线布局。', sharedWithLibrary: true, ownedByViewer: true, readingMinutes: 12, createdAt: '2026-11-24T15:30:00Z', updatedAt: '2026-11-24T15:30:00Z' },
          ],
          nextCursor: null,
        });
      }
      if (apiPath === '/article-collections') {
        return send({
          items: [
            {
              id: 'col-1',
              title: '阅读方法与知识管理精选',
              description: '收录长期值得复读的深度阅读与笔记整理长文。',
              visibility: 'MEMBERS',
              ownerId: 'user-owner',
              ownerDisplayName: '林',
              ownedByViewer: true,
              editable: true,
              articleCount: 2,
              revision: 1,
              updatedAt: '2026-11-25T12:00:00Z',
              previewArticles: [
                { id: 'art-1', title: '深读时代的个人藏书与笔记方法论', author: '林栖迟' },
                { id: 'art-2', title: '明代藏书楼建筑形制与古典园林空间', author: '苏与白' },
              ],
            },
          ],
        });
      }
      if (apiPath === '/articles/notes' || apiPath === '/articles/knowledge') return send({ items: [] });
      if (apiPath === '/auth/two-factor/status') {
        return send({ enabled: true, configured: true, bound: state.twoFactorBound, verified: state.twoFactorVerified, expiresAt: state.twoFactorVerified ? Date.now() + 300_000 : 0, loginTwoFactorEnabled: false });
      }
      if (apiPath === '/vault/config') return send({ configured: true, version: 2 });
      if (apiPath === '/vault/objects') {
        return send({
          items: [
            { id: 'vobj-1', title: '家庭财务与房产合同归档.pdf', format: 'PDF', sizeBytes: 12_480_000, chunkCount: 12, state: 'READY', createdAt: '2026-11-22T09:00:00Z' },
            { id: 'vobj-2', title: '2026 个人随笔手稿.epub', format: 'EPUB', sizeBytes: 3_120_000, chunkCount: 3, state: 'READY', createdAt: '2026-11-24T20:15:00Z' },
          ],
        });
      }
      if (apiPath === '/ai/providers') {
        return send({ items: [{ id: 'deepseek', label: 'DeepSeek', type: 'OPENAI_COMPATIBLE' }, { id: 'openai', label: 'OpenAI', type: 'OPENAI_COMPATIBLE' }, { id: 'qwen', label: '通义千问', type: 'OPENAI_COMPATIBLE' }, { id: 'ollama', label: 'Ollama（本地）', type: 'OPENAI_COMPATIBLE' }] });
      }
      return send({});
    }

    const resolved = resolveSafeDemoFile(demoDistDir, pathname);
    if (resolved.errorStatus) {
      res.writeHead(resolved.errorStatus, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(resolved.errorStatus === 400 ? 'Bad Request' : 'Forbidden');
      return;
    }

    const { filePath } = resolved;
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    pipeline(fs.createReadStream(filePath), res).catch((err) => {
      if (err?.code !== 'ERR_STREAM_PREMATURE_CLOSE') {
        res.destroy();
      }
    });
  });

  return new Promise((resolve) => {
    server.listen(0, 'localhost', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://localhost:${addr.port}` });
    });
  });
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function clickByText(page, texts) {
  return page.evaluate((list) => {
    const els = [...document.querySelectorAll('button, a, [role="button"], [role="tab"], [role="menuitem"]')];
    for (const target of list) {
      const found = els.find((el) => {
        const t = (el.textContent || '').trim();
        return t === target || t.includes(target);
      });
      if (found) {
        found.click();
        return true;
      }
    }
    return false;
  }, texts);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const puppeteer = loadPuppeteer();
  const executablePath = findChromeExecutable();
  console.log(`Using real browser: ${executablePath}`);

  const state = { setupInitialized: true, twoFactorBound: false, twoFactorVerified: false, allPerms: loadPermissionCodes() };
  let serverObj = null;
  let baseUrl = args.url;

  if (!baseUrl) {
    if (!fs.existsSync(path.join(demoDistDir, 'index.html'))) {
      throw new Error(`Demo bundle not found at ${demoDistDir}.`);
    }
    serverObj = await startLocalDemoServer(state);
    baseUrl = serverObj.baseUrl;
    console.log(`Serving real Humite frontend at ${baseUrl}`);
  }

  const browser = await puppeteer.launch({
    executablePath,
    headless: true,
    defaultViewport: { width: 1440, height: 880, deviceScaleFactor: 2 },
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--lang=zh-CN'],
  });

  try {
    const page = await browser.newPage();
    await page.setExtraHTTPHeaders({ 'Accept-Language': 'zh-CN,zh;q=0.9' });

    const snap = async (filename, delay = 700) => {
      await wait(delay);
      await page.screenshot({ path: path.join(outDir, filename), fullPage: false });
      console.log(`Captured REAL screenshot -> ${filename}`);
    };

    if (!args.url) {
      state.setupInitialized = false;
      await page.goto(`${baseUrl}/setup`, { waitUntil: 'networkidle2' });
      await snap('real-setup-owner.png', 900);
      state.setupInitialized = true;
    }

    await page.goto(`${baseUrl}/login`, { waitUntil: 'networkidle2' });
    await snap('real-login-and-recovery.png', 800);

    const username = args.user || 'owner';
    const password = args.pass || 'humite123456';
    await page.evaluate((u, p) => {
      const inputs = [...document.querySelectorAll('input')];
      const setVal = (el, val) => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(el, val);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      };
      if (inputs[0]) setVal(inputs[0], u);
      if (inputs[1]) setVal(inputs[1], p);
    }, username, password);
    await clickByText(page, ['登录', 'Sign In']);
    await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 8000 }).catch(() => {});
    await wait(1000);

    await page.goto(`${baseUrl}/library`, { waitUntil: 'networkidle2' });
    await snap('real-nav-and-language.png', 900);

    await page.goto(`${baseUrl}/library?advanced=1`, { waitUntil: 'networkidle2' });
    await snap('real-library-advanced-filter.png', 900);

    await page.goto(`${baseUrl}/library`, { waitUntil: 'networkidle2' });
    await clickByText(page, ['上传书籍', 'Upload Books']);
    await snap('real-upload-dialog.png', 900);

    await page.goto(`${baseUrl}/library/uploads/upload-demo-1`, { waitUntil: 'networkidle2' });
    await snap('real-upload-review.png', 1000);

    await page.goto(`${baseUrl}/library/books/book-1`, { waitUntil: 'networkidle2' });
    await snap('real-book-detail-actions.png', 900);

    await page.goto(`${baseUrl}/library/books/book-1/edit`, { waitUntil: 'networkidle2' });
    await snap('real-book-edit-ai.png', 1000);

    await page.goto(`${baseUrl}/library/overview`, { waitUntil: 'networkidle2' });
    await snap('real-library-overview.png', 900);

    await page.goto(`${baseUrl}/reader/book-1`, { waitUntil: 'networkidle2' });
    await wait(1200);
    await clickByText(page, ['阅读设置', '目录']);
    await snap('real-reader-controls.png', 800);
    await clickByText(page, ['本书笔记', '笔记']);
    await snap('real-reader-annotate.png', 800);

    await page.goto(`${baseUrl}/annotations/books`, { waitUntil: 'networkidle2' });
    await snap('real-notes-hub-export.png', 900);
    await clickByText(page, ['写随笔', 'Write Essay']);
    await snap('real-write-essay.png', 900);

    await page.goto(`${baseUrl}/discover?tab=booklists`, { waitUntil: 'networkidle2' });
    await clickByText(page, ['新建书单', 'New Booklist']);
    await snap('real-discover-booklist.png', 900);

    await page.goto(`${baseUrl}/discover?tab=collections`, { waitUntil: 'networkidle2' });
    await clickByText(page, ['新建合集', 'New Collection']);
    await snap('real-discover-collection.png', 900);

    await page.goto(`${baseUrl}/knowledge-graph`, { waitUntil: 'networkidle2' });
    await clickByText(page, ['分析书籍', 'Analyze Books']);
    await snap('real-knowledge-analyze.png', 1000);

    await page.goto(`${baseUrl}/articles`, { waitUntil: 'networkidle2' });
    await clickByText(page, ['添加文章', 'Add Article']);
    await snap('real-articles-clipper.png', 900);

    if (!args.url) {
      state.twoFactorBound = false;
      state.twoFactorVerified = false;
    }
    await page.goto(`${baseUrl}/vault`, { waitUntil: 'networkidle2' });
    await snap('real-vault-onboarding.png', 900);

    if (!args.url) {
      state.twoFactorBound = true;
      state.twoFactorVerified = true;
      await page.goto(`${baseUrl}/vault`, { waitUntil: 'networkidle2' });
      await snap('real-vault-unlocked.png', 900);
    }

    await page.goto(`${baseUrl}/profile`, { waitUntil: 'networkidle2' });
    await snap('real-global-search-profile.png', 900);

    await page.goto(`${baseUrl}/settings#catalog/library-roots`, { waitUntil: 'networkidle2' });
    await snap('real-settings-catalog.png', 900);

    await page.goto(`${baseUrl}/settings#users`, { waitUntil: 'networkidle2' });
    await snap('real-settings-users-roles.png', 900);

    await page.goto(`${baseUrl}/settings#users/security`, { waitUntil: 'networkidle2' });
    await snap('real-settings-security-site.png', 900);

    await page.goto(`${baseUrl}/settings#system/updates`, { waitUntil: 'networkidle2' });
    await snap('real-settings-services-updates.png', 900);

    await page.goto(`${baseUrl}/virtual-library`, { waitUntil: 'networkidle2' });
    await snap('real-ming-library-hud.png', 2200);

    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await page.goto(`${baseUrl}/library`, { waitUntil: 'networkidle2' });
    await snap('real-mobile-bottom-nav.png', 1000);
  } finally {
    await browser.close();
    if (serverObj) serverObj.server.close();
  }

  if (!args.noBuild) {
    console.log('\nRebuilding Next.js + Fumadocs docs site with all real screenshots...');
    const opts = { cwd: docsRoot, stdio: 'inherit' };
    execFileSync(process.execPath, ['scripts/build-export.mjs'], opts);
    execFileSync(process.execPath, ['scripts/check-output.mjs'], opts);
    console.log('\nAll 26 real screenshots captured and docs site rebuilt successfully!');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
