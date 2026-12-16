import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  assert,
  assertEqual,
  assertGreaterThan,
  assertIncludes,
  assertNotIncludes,
  defineTest,
} from './lib/assertions.mjs';
import {
  ALL_DOC_ROUTES,
  LEGACY_FORBIDDEN_FILES,
  ROOT_DIR,
  SITE_ORIGIN,
  STATIC_ASSETS,
  VIEWPORTS,
  canonicalRoute,
  distHtmlCandidates,
  normalizeRoute,
} from './lib/constants.mjs';

function existsInDist(rel) {
  return fs.existsSync(path.join(ROOT_DIR, 'dist', rel));
}

function findNextConfig() {
  for (const name of ['next.config.mjs', 'next.config.ts', 'next.config.js']) {
    const full = path.join(ROOT_DIR, name);
    if (fs.existsSync(full)) return full;
  }
  return null;
}

function listFilesRecursive(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  const stack = [dir];
  while (stack.length) {
    const cur = stack.pop();
    for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
      const full = path.join(cur, entry.name);
      if (entry.isDirectory()) stack.push(full);
      else if (entry.isFile()) out.push(full);
    }
  }
  return out;
}

function resolveDistHtmlFile(route) {
  for (const rel of distHtmlCandidates(route)) {
    const full = path.join(ROOT_DIR, 'dist', rel);
    if (fs.existsSync(full)) return full;
  }
  return null;
}

export const tier1Tests = [
  defineTest({
    id: 'T1-R1',
    tier: 1,
    feature: 'F1 Toolchain & Build',
    name: 'package.json removes @rspress/core and rspress.config.ts is absent',
    fn: async () => {
      const pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8'));
      const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
      assertEqual(deps['@rspress/core'], undefined, '@rspress/core must be removed from package.json');
      assert(Boolean(deps.next), 'next must be present in package.json dependencies');
      assertNotIncludes(pkg.scripts?.dev || '', 'rspress', 'scripts.dev must not invoke rspress');
      assertNotIncludes(pkg.scripts?.build || '', 'rspress', 'scripts.build must not invoke rspress');
      for (const cfg of ['rspress.config.ts', 'rspress.config.mjs', 'rspress.config.js']) {
        assert(!fs.existsSync(path.join(ROOT_DIR, cfg)), `${cfg} must be removed`);
      }
    },
  }),

  defineTest({
    id: 'T1-R2',
    tier: 1,
    feature: 'F1 Toolchain & Build',
    name: '.openai/hosting.json targets dist and next.config configures static export',
    fn: async () => {
      const hosting = JSON.parse(
        fs.readFileSync(path.join(ROOT_DIR, '.openai', 'hosting.json'), 'utf8'),
      );
      assertEqual(hosting?.static?.directory, 'dist', '.openai/hosting.json static directory');
      const nextConfigPath = findNextConfig();
      assert(Boolean(nextConfigPath), 'next.config.{mjs,ts,js} must exist');
      const raw = fs.readFileSync(nextConfigPath, 'utf8');
      assert(/output\s*:\s*['"]export['"]/.test(raw), 'next.config must set output: "export"');
      assert(/trailingSlash\s*:\s*true/.test(raw), 'next.config must set trailingSlash: true');
    },
  }),

  defineTest({
    id: 'T1-R3',
    tier: 1,
    feature: 'F1 Toolchain & Build',
    name: 'Decoupled content/humite/<lang>/ holds 21+21 docs with zero @rspress/core imports',
    fn: async () => {
      assert(!fs.existsSync(path.join(ROOT_DIR, 'content', 'site')), 'content/site must be removed');
      const zhDocs = listFilesRecursive(path.join(ROOT_DIR, 'content', 'humite', 'zh')).filter(f => /\.mdx?$/.test(f));
      const enDocs = listFilesRecursive(path.join(ROOT_DIR, 'content', 'humite', 'en')).filter(f => /\.mdx?$/.test(f));

      assertEqual(zhDocs.length, 21, 'Chinese content doc count');
      assertEqual(enDocs.length, 21, 'English content doc count');
      assert(fs.existsSync(path.join(ROOT_DIR, 'content', 'humite', 'zh', 'meta.json')), 'content/humite/zh/meta.json must exist');
      assert(fs.existsSync(path.join(ROOT_DIR, 'content', 'humite', 'en', 'meta.json')), 'content/humite/en/meta.json must exist');

      const codeAndContentFiles = [
        ...listFilesRecursive(path.join(ROOT_DIR, 'content')),
        ...listFilesRecursive(path.join(ROOT_DIR, 'src')),
      ].filter(f => /\.(mdx?|tsx?|jsx?|mjs)$/.test(f));
      for (const file of codeAndContentFiles) {
        const raw = fs.readFileSync(file, 'utf8');
        const text = /\.mdx?$/.test(file) ? raw.replace(/```[\s\S]*?```/g, '') : raw;
        assertNotIncludes(text, '@rspress/core', `Legacy @rspress/core import in ${path.relative(ROOT_DIR, file)}`);
      }
    },
  }),

  defineTest({
    id: 'T1-R4',
    tier: 1,
    feature: 'F1 Toolchain & Build',
    name: 'public/ contains all 36 static assets and replica/ is unmodified',
    fn: async () => {
      const publicDir = path.join(ROOT_DIR, 'public');
      assert(fs.existsSync(publicDir), 'Root public/ directory must exist');
      for (const asset of STATIC_ASSETS) {
        const full = path.join(publicDir, asset.replace(/^\/+/, ''));
        assert(fs.existsSync(full), `Missing asset in public/: ${asset}`);
        assertGreaterThan(fs.statSync(full).size, 0, `Empty asset in public/: ${asset}`);
      }
      assert(fs.existsSync(path.join(ROOT_DIR, 'replica')), 'replica/ reference directory must exist');
      const replicaStatus = execFileSync('git', ['status', '--porcelain', 'replica/'], {
        cwd: ROOT_DIR,
        encoding: 'utf8',
      }).trim();
      assertEqual(replicaStatus, '', `replica/ must remain clean, got:\n${replicaStatus}`);
    },
  }),

  defineTest({
    id: 'T1-R5',
    tier: 1,
    feature: 'F1 Toolchain & Build',
    name: 'dist/ export contains index, en, sitemap.xml, robots.txt, search artifacts, and no llms*.txt',
    fn: async () => {
      assert(existsInDist('index.html'), 'dist/index.html must exist');
      assert(existsInDist(path.join('en', 'index.html')), 'dist/en/index.html must exist');
      assert(existsInDist('sitemap.xml'), 'dist/sitemap.xml must exist');
      assert(existsInDist('robots.txt'), 'dist/robots.txt must exist');

      const hasSearchJson = existsInDist('search-index.json') && existsInDist('search-index.en.json');
      const hasStaticApiSearch =
        existsInDist(path.join('api', 'search')) ||
        existsInDist(path.join('api', 'search.json')) ||
        existsInDist(path.join('api', 'search', 'index.html'));
      assert(
        hasSearchJson || hasStaticApiSearch,
        'dist/ must contain offline search artifact (search-index.json + search-index.en.json or api/search)',
      );

      for (const legacy of LEGACY_FORBIDDEN_FILES) {
        assert(!existsInDist(legacy), `Forbidden legacy file present in dist/: ${legacy}`);
      }
    },
  }),

  defineTest({
    id: 'T1-H1',
    tier: 1,
    feature: 'F2 Homepage & Brand UI',
    name: 'Root / renders HTTP 200 standalone animated homepage with data-devday-banner and no overview-grid',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      const res = await page.goto(`${origin}/`);
      assertEqual(res.status, 200, 'GET / status');

      const info = await page.evaluate(() => {
        const banner = document.querySelector('[data-devday-banner]');
        const overviewGrid = document.querySelectorAll('.overview-grid').length;
        const h1 = document.querySelector('h1');
        const lang = document.documentElement.getAttribute('lang') || '';
        const cta = document.querySelector('a.landing-primary, main a[href*="/humite/"]');
        return {
          hasBanner: Boolean(banner),
          overviewGrid,
          h1Text: h1?.textContent?.trim() || '',
          lang,
          ctaHref: cta?.getAttribute('href') || '',
          ctaText: cta?.textContent?.trim() || '',
        };
      });

      assert(info.hasBanner, '[data-devday-banner] must render on /');
      assertEqual(info.overviewGrid, 0, '.overview-grid must not render on /');
      assert(info.h1Text.length > 0, '<h1> must be non-empty on /');
      assert(/^zh/i.test(info.lang), `Expected zh lang on /, got "${info.lang}"`);
      assertIncludes(info.ctaHref, '/humite/', 'Primary CTA on / should link to /humite/');
    },
  }),

  defineTest({
    id: 'T1-H2',
    tier: 1,
    feature: 'F2 Homepage & Brand UI',
    name: '/en/ renders HTTP 200 English homepage with <html lang="en"> and English CTA',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      const res = await page.goto(`${origin}/en/`);
      assertEqual(res.status, 200, 'GET /en/ status');

      const info = await page.evaluate(() => {
        const banner = document.querySelector('[data-devday-banner]');
        const overviewGrid = document.querySelectorAll('.overview-grid').length;
        const h1 = document.querySelector('h1')?.textContent?.trim() || '';
        const lang = document.documentElement.getAttribute('lang') || '';
        const cta = document.querySelector('a.landing-primary, main a[href*="/en/humite/"]');
        return {
          hasBanner: Boolean(banner),
          overviewGrid,
          h1,
          lang,
          ctaHref: cta?.getAttribute('href') || '',
          ctaText: cta?.textContent?.trim() || '',
        };
      });

      assert(info.hasBanner, '[data-devday-banner] must render on /en/');
      assertEqual(info.overviewGrid, 0, '.overview-grid must not render on /en/');
      assert(info.h1.length > 0, '<h1> must be non-empty on /en/');
      assertEqual(info.lang, 'en', '<html lang="en"> on /en/');
      assertIncludes(info.ctaHref, '/en/humite/', 'English CTA must link to /en/humite/');
      assert(/browse docs/i.test(info.ctaText), `Expected "Browse docs" CTA, got "${info.ctaText}"`);
    },
  }),

  defineTest({
    id: 'T1-H3',
    tier: 1,
    feature: 'F2 Homepage & Brand UI',
    name: 'SignalHeroTitle renders .signal-word-brand ("Elexvx") with green accent and weight >= 600',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.goto(`${origin}/`);

      const brand = await page.evaluate(() => {
        const title = document.querySelector('[data-signal-title], .signal-title');
        const el = document.querySelector('.signal-word-brand');
        if (!title || !el) return null;
        const cs = getComputedStyle(el);
        return {
          text: el.textContent?.replace(/\s+/g, '').trim() || '',
          color: cs.color,
          fontWeight: Number.parseInt(cs.fontWeight, 10) || 0,
        };
      });

      assert(Boolean(brand), 'SignalHeroTitle and .signal-word-brand must exist');
      assertIncludes(brand.text, 'Elexvx', 'Brand span text must contain Elexvx');
      assert(
        brand.color === 'rgb(4, 184, 76)' || brand.color === 'rgb(0, 138, 56)',
        `Expected Elexvx green accent rgb(4, 184, 76) or rgb(0, 138, 56), got ${brand.color}`,
      );
      assert(brand.fontWeight >= 600, `Expected Elexvx font-weight >= 600, got ${brand.fontWeight}`);
    },
  }),

  defineTest({
    id: 'T1-H4',
    tier: 1,
    feature: 'F2 Homepage & Brand UI',
    name: 'ElexvxMark renders in idle state with SVG and aria-live="polite" region',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.goto(`${origin}/`);

      const mark = await page.evaluate(() => {
        const btn = document.querySelector('button.elexvx-mark');
        if (!btn) return null;
        const svg = btn.querySelector('svg');
        const status = document.querySelector('[role="status"][aria-live="polite"]');
        const rect = btn.getBoundingClientRect();
        return {
          expression: btn.getAttribute('data-expression'),
          ariaLabel: btn.getAttribute('aria-label') || '',
          hasSvg: Boolean(svg),
          hasStatus: Boolean(status),
          width: rect.width,
          height: rect.height,
        };
      });

      assert(Boolean(mark), 'button.elexvx-mark must exist on /');
      assertEqual(mark.expression, 'idle', 'Initial ElexvxMark data-expression');
      assert(mark.hasSvg, 'ElexvxMark must contain an <svg>');
      assert(mark.hasStatus, 'ElexvxMark must include [role="status"][aria-live="polite"]');
      assertGreaterThan(mark.width, 20, 'ElexvxMark width');
      assertGreaterThan(mark.height, 20, 'ElexvxMark height');
    },
  }),

  defineTest({
    id: 'T1-H5',
    tier: 1,
    feature: 'F2 Homepage & Brand UI',
    name: 'Humite card links to /humite/ & /en/humite/ and Footer renders on homepages',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();

      await page.goto(`${origin}/`);
      const zh = await page.evaluate(() => {
        const footer = document.querySelector('#site-footer, footer');
        const rect = footer?.getBoundingClientRect();
        return {
          cardHref: document.querySelector('.landing-project-humite, #projects a[href*="/humite/"]')?.getAttribute('href') || '',
          footerVisible: Boolean(footer && getComputedStyle(footer).display !== 'none' && rect && rect.height > 0),
        };
      });
      assertIncludes(zh.cardHref, '/humite/', 'ZH Humite card href');
      assert(zh.footerVisible, 'Footer must be visible on /');

      await page.goto(`${origin}/en/`);
      const en = await page.evaluate(() => {
        const footer = document.querySelector('#site-footer, footer');
        const rect = footer?.getBoundingClientRect();
        return {
          cardHref: document.querySelector('.landing-project-humite, #projects a[href*="/humite/"]')?.getAttribute('href') || '',
          footerVisible: Boolean(footer && getComputedStyle(footer).display !== 'none' && rect && rect.height > 0),
        };
      });
      assertIncludes(en.cardHref, '/en/humite/', 'EN Humite card href');
      assert(en.footerVisible, 'Footer must be visible on /en/');
    },
  }),

  defineTest({
    id: 'T1-S1',
    tier: 1,
    feature: 'F3 Global Shell & Nav',
    name: 'Fixed 64px Header renders logo, 2 nav entries, website link, search, theme toggle, language switcher',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.desktop);
      await page.goto(`${origin}/`);

      const header = await page.evaluate(() => {
        const h = document.querySelector('header.global-nav, header');
        if (!h) return null;
        const rect = h.getBoundingClientRect();
        const navLinks = Array.from(h.querySelectorAll('.desktop-nav a, nav a'))
          .map(a => a.textContent?.trim())
          .filter(Boolean);
        return {
          height: rect.height,
          hasBrandLogo: Boolean(h.querySelector('.brand-logo img, a.brand-lockup img, img')),
          navLinks,
          hasWebsite: Boolean(h.querySelector('a[href*="elexvx.com"]')),
          hasSearch: Boolean(h.querySelector('.header-search, button[aria-label*="搜索"], button[aria-label*="Search"]')),
          hasThemeToggle: Boolean(h.querySelector('.header-theme-toggle, button[aria-label*="模式"], button[aria-label*="mode"]')),
          hasLangSwitcher: Boolean(h.querySelector('.language-trigger, button[aria-label*="语言"], button[aria-label*="Language"]')),
        };
      });

      assert(Boolean(header), 'Header must exist');
      assert(header.height >= 62 && header.height <= 66, `Header height expected ~64px, got ${header.height}`);
      assert(header.hasBrandLogo, 'Brand logo must render in header');
      assertEqual(header.navLinks.length, 2, `Expected 2 nav links (首页, 文档), got ${JSON.stringify(header.navLinks)}`);
      assert(
        header.navLinks.includes('首页') && header.navLinks.includes('文档') && !header.navLinks.includes('资源'),
        `Unexpected header nav links: ${JSON.stringify(header.navLinks)}`,
      );
      assert(header.hasWebsite, 'Header website link must exist');
      assert(header.hasSearch, 'Header search trigger must exist');
      assert(header.hasThemeToggle, 'Header theme toggle must exist');
      assert(header.hasLangSwitcher, 'Header language switcher must exist');
    },
  }),

  defineTest({
    id: 'T1-S2',
    tier: 1,
    feature: 'F3 Global Shell & Nav',
    name: 'Default theme mode is auto (sunrise/sunset) and matching brand logo is active',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.goto(`${origin}/`);
      await page.evaluate(() => localStorage.clear());
      await page.reload();

      const theme = await page.evaluate(() => {
        const darkLogo = document.querySelector('header .logo-dark');
        const lightLogo = document.querySelector('header .logo-light');
        return {
          dataTheme: document.documentElement.dataset.theme || '',
          themeMode: document.documentElement.dataset.themeMode || '',
          darkDisplay: darkLogo ? getComputedStyle(darkLogo).display : null,
          lightDisplay: lightLogo ? getComputedStyle(lightLogo).display : null,
        };
      });

      assertEqual(theme.themeMode, 'auto', 'Default html[data-theme-mode] must be auto');
      assert(
        theme.dataTheme === 'dark' || theme.dataTheme === 'light',
        `Expected html[data-theme] to be dark or light, got "${theme.dataTheme}"`,
      );
      assert(theme.darkDisplay !== null && theme.lightDisplay !== null, 'Header must render both .logo-dark and .logo-light');
      if (theme.dataTheme === 'light') {
        assert(theme.lightDisplay !== 'none', 'Light-mode black logo should be visible in light mode');
        assertEqual(theme.darkDisplay, 'none', 'Dark-mode white logo should be hidden in light mode');
      } else {
        assert(theme.darkDisplay !== 'none', 'Dark-mode white logo should be visible in dark mode');
        assertEqual(theme.lightDisplay, 'none', 'Light-mode black logo should be hidden in dark mode');
      }
    },
  }),

  defineTest({
    id: 'T1-S3',
    tier: 1,
    feature: 'F3 Global Shell & Nav',
    name: '/docs and /en/docs emit refresh redirects with H1/canonical/noindex and navigate to /humite/ & /en/humite/',
    fn: async ({ getServerOrigin, getPage }) => {
      for (const [src, target] of [
        ['/docs', '/humite/'],
        ['/en/docs', '/en/humite/'],
      ]) {
        const htmlFile = resolveDistHtmlFile(src);
        assert(Boolean(htmlFile), `Missing static HTML for ${src}`);
        const html = fs.readFileSync(htmlFile, 'utf8');
        assert(/http-equiv=["']refresh["']/i.test(html), `${src} HTML missing meta refresh`);
        assert(/<h1[\s>]/i.test(html), `${src} HTML missing <h1>`);
        assertIncludes(html, `${SITE_ORIGIN}${target}`, `${src} canonical must point to ${target}`);
        assert(/noindex/i.test(html), `${src} HTML must include noindex`);
      }

      const origin = await getServerOrigin();
      const page = await getPage();
      await page.goto(`${origin}/docs`);
      await page.waitForFunction(() => window.location.pathname.includes('/humite/'), { timeout: 10000 });
      assertIncludes(await page.url(), '/humite/', '/docs did not redirect to /humite/');

      await page.goto(`${origin}/en/docs`);
      await page.waitForFunction(() => window.location.pathname.includes('/en/humite/'), { timeout: 10000 });
      assertIncludes(await page.url(), '/en/humite/', '/en/docs did not redirect to /en/humite/');
    },
  }),

  defineTest({
    id: 'T1-S4',
    tier: 1,
    feature: 'F3 Global Shell & Nav',
    name: 'SearchDialog opens on Cmd/Ctrl+K and closes on Escape',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.goto(`${origin}/`);

      await page.pressKey('k', { modifiers: ['Control'] });
      await page.waitForSelector('[role="dialog"]', { visible: true, timeout: 8000 });
      const hasInput = await page.evaluate(() => Boolean(document.querySelector('[role="dialog"] input')));
      assert(hasInput, 'Search dialog must contain an <input>');

      await page.pressKey('Escape');
      await page.waitForFunction(() => !document.querySelector('[role="dialog"]'), { timeout: 8000 });
    },
  }),

  defineTest({
    id: 'T1-S5',
    tier: 1,
    feature: 'F3 Global Shell & Nav',
    name: 'Unknown route renders 404 ErrorPage, Footer, and noindex metadata',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      const res = await page.goto(`${origin}/non-existent-e2e-404`);
      assertEqual(res.status, 404, 'Unknown route must return HTTP 404');

      const info = await page.evaluate(() => ({
        bodyText: document.body.innerText || '',
        h1: document.querySelector('h1')?.textContent?.trim() || '',
        hasFooter: Boolean(document.querySelector('#site-footer, footer')),
        robots: document.querySelector('meta[name="robots"]')?.getAttribute('content') || '',
      }));

      assertIncludes(info.bodyText, '404', '404 page must show 404');
      assert(
        info.h1.includes('这一页，暂时找不到了') || /could not be found/i.test(info.h1),
        `Unexpected 404 h1: "${info.h1}"`,
      );
      assert(info.hasFooter, '404 page must render Footer');
      assert(/noindex/i.test(info.robots), `404 page should have noindex robots meta, got "${info.robots}"`);
    },
  }),

  defineTest({
    id: 'T1-D1',
    tier: 1,
    feature: 'F4 Docs Layout & MDX',
    name: 'All 42 doc routes return HTTP 200 with <h1>, description, canonical, hreflang, and official SEO tags',
    fn: async ({ getServerOrigin }) => {
      const origin = await getServerOrigin();
      const errors = [];

      for (const route of ALL_DOC_ROUTES) {
        const res = await fetch(`${origin}${route}`);
        if (res.status !== 200) {
          errors.push(`${route}: HTTP ${res.status}`);
          continue;
        }
        const html = await res.text();
        const h1TagCount = (html.match(/<h1[\s>]/gi) || []).length;
        const h1Matches = Array.from(html.matchAll(/<h1(?:\s[^>]*)?>([\s\S]*?)<\/h1>/gi));
        if (h1TagCount !== 1 || h1Matches.length !== 1) {
          errors.push(`${route}: expected 1 <h1>, got ${h1TagCount}`);
        } else {
          const h1Text = h1Matches[0][1].replace(/<[^>]*>/g, '').replace(/&nbsp;/gi, ' ').trim();
          if (h1Text.length === 0) {
            errors.push(`${route}: <h1> text must not be empty`);
          }
        }
        const descMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
          html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
        if (!descMatch || !descMatch[1].trim()) errors.push(`${route}: missing/empty meta description`);

        const canonMatch = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i) ||
          html.match(/<link[^>]+href=["']([^"']+)["'][^>]+rel=["']canonical["']/i);
        const expectedCanon = normalizeRoute(`${SITE_ORIGIN}${canonicalRoute(route)}`);
        const actualCanon = canonMatch ? normalizeRoute(canonMatch[1]) : '';
        if (actualCanon !== expectedCanon) {
          errors.push(`${route}: canonical "${actualCanon}" !== "${expectedCanon}"`);
        }

        const hasZhHreflang =
          /rel=["']alternate["'][^>]+hreflang=["']zh-CN["']/i.test(html) ||
          /hreflang=["']zh-CN["'][^>]+rel=["']alternate["']/i.test(html);
        const hasEnHreflang =
          /rel=["']alternate["'][^>]+hreflang=["']en["']/i.test(html) ||
          /hreflang=["']en["'][^>]+rel=["']alternate["']/i.test(html);
        if (!hasZhHreflang || !hasEnHreflang) {
          errors.push(`${route}: missing both hreflang="zh-CN" (${hasZhHreflang}) and hreflang="en" (${hasEnHreflang})`);
        }
        if (!/rel=["']sitemap["']/i.test(html)) {
          errors.push(`${route}: missing <link rel="sitemap">`);
        }
        if (!/property=["']og:site_name["']/i.test(html) || !/property=["']og:image["']/i.test(html)) {
          errors.push(`${route}: missing og:site_name or og:image`);
        }
        if (!/name=["']twitter:image["']/i.test(html) || !/summary_large_image/i.test(html)) {
          errors.push(`${route}: missing summary_large_image twitter metadata`);
        }
        if (!/type=["']text\/markdown["']/i.test(html)) {
          errors.push(`${route}: missing <link rel="alternate" type="text/markdown">`);
        }
      }

      assertEqual(errors.length, 0, `Doc route HTML metadata errors:\n${errors.join('\n')}`);
    },
  }),

  defineTest({
    id: 'T1-D2',
    tier: 1,
    feature: 'F4 Docs Layout & MDX',
    name: '3-column desktop reading layout renders sidebar left, article center, TOC right, no footer',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.desktop);
      await page.goto(`${origin}/humite/getting-started`);

      const layout = await page.evaluate(() => {
        const sidebar = document.querySelector('#nd-sidebar, .doc-sidebar, aside[aria-label*="目录"], nav[aria-label*="目录"]');
        const main = document.querySelector('#nd-page, .doc-main, main article, article');
        const toc = document.querySelector('#nd-toc, .page-outline, aside[aria-label*="本页目录"], [aria-label*="On this page"]');
        const footer = document.querySelector('#site-footer, footer');
        return {
          sidebarRect: sidebar ? sidebar.getBoundingClientRect().toJSON() : null,
          mainRect: main ? main.getBoundingClientRect().toJSON() : null,
          tocRect: toc ? toc.getBoundingClientRect().toJSON() : null,
          hasFooter: Boolean(footer && getComputedStyle(footer).display !== 'none'),
        };
      });

      assert(Boolean(layout.sidebarRect && layout.sidebarRect.width > 0), 'Left sidebar must be visible');
      assert(Boolean(layout.mainRect && layout.mainRect.width > 0), 'Main article must be visible');
      assert(Boolean(layout.tocRect && layout.tocRect.width > 0), 'Right TOC must be visible');
      assert(layout.sidebarRect.right <= layout.mainRect.left + 8, 'Sidebar must sit left of main content');
      assert(layout.tocRect.left >= layout.mainRect.right - 8, 'TOC must sit right of main content');
      assert(!layout.hasFooter, 'Doc reading pages must not render Footer');
    },
  }),

  defineTest({
    id: 'T1-D3',
    tier: 1,
    feature: 'F4 Docs Layout & MDX',
    name: 'Sidebar displays 5 Humite groups and marks current page aria-current="page"',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.desktop);
      await page.goto(`${origin}/humite/getting-started`);

      const sidebar = await page.evaluate(() => {
        const aside = document.querySelector('#nd-sidebar, .doc-sidebar, aside[aria-label*="目录"]');
        if (!aside) return null;
        const groups = aside.querySelectorAll(
          '.sidebar-group, section, [data-sidebar-group], [data-radix-scroll-area-viewport] button[aria-expanded], p',
        );
        const activeLinks = Array.from(aside.querySelectorAll('a[aria-current="page"]')).map(a => ({
          href: a.getAttribute('href'),
          text: a.textContent?.trim() || '',
        }));
        const docTitle =
          document.querySelector('#nd-page > .doc-page-title, main h1, h1')?.textContent?.trim() || '';
        return {
          groupCount: groups.length,
          activeLinks,
          docTitle,
        };
      });

      assert(Boolean(sidebar), 'Sidebar must exist');
      assert(sidebar.groupCount >= 5, `Expected 5 Humite sidebar groups, got ${sidebar.groupCount}`);
      assert(
        sidebar.activeLinks.some(item => item.href && item.href.includes('/humite/getting-started')),
        `Expected active sidebar link for /humite/getting-started, got ${JSON.stringify(sidebar.activeLinks)}`,
      );
      assertEqual(
        sidebar.activeLinks[0]?.text,
        sidebar.docTitle,
        'Sidebar active route label must match right-hand document <h1> title',
      );
    },
  }),

  defineTest({
    id: 'T1-D4',
    tier: 1,
    feature: 'F4 Docs Layout & MDX',
    name: 'Humite docs render Fumadocs Cards and Shiki code blocks, while removed /markdown routes return 404',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();

      for (const removed of ['/markdown', '/en/markdown']) {
        const res = await fetch(`${origin}${removed}`);
        assertEqual(res.status, 404, `Removed route ${removed} must return HTTP 404`);
      }

      for (const route of ['/humite/', '/en/humite/']) {
        await page.goto(`${origin}${route}`);
        const cardCount = await page.evaluate(() => {
          const article = document.querySelector('article, main') || document.body;
          return Array.from(article.querySelectorAll('a[data-card]')).filter(a => {
            const href = a.getAttribute('href') || '';
            return href.includes('/humite/getting-started') || href.includes('/humite/architecture');
          }).length;
        });
        assert(cardCount >= 2, `${route}: Fumadocs Card links missing`);
      }

      for (const route of ['/humite/getting-started', '/en/humite/getting-started']) {
        await page.goto(`${origin}${route}`);
        const shiki = await page.evaluate(() => {
          const article = document.querySelector('article, main') || document.body;
          const shikiPre = Array.from(article.querySelectorAll('pre')).find(
            pre => pre.textContent?.includes('bash docker/deploy.sh') && !pre.textContent?.includes('```'),
          );
          const shikiFigure = shikiPre?.closest('figure.shiki');
          const hasTokens = Boolean(shikiPre?.querySelector('code span[style]'));
          const hasCopyBtn = Boolean(shikiFigure?.querySelector('button'));
          return { hasShikiPre: Boolean(shikiPre), hasTokens, hasCopyBtn };
        });
        assert(shiki.hasShikiPre, `${route}: Shiki code block missing`);
        assert(shiki.hasTokens, `${route}: Shiki syntax highlight tokens missing`);
        assert(shiki.hasCopyBtn, `${route}: Shiki copy button missing`);
      }
    },
  }),

  defineTest({
    id: 'T1-D5',
    tier: 1,
    feature: 'F4 Docs Layout & MDX',
    name: 'Zero console errors, page errors, or >=400 network requests across sampled zh/en pages',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      const samples = [
        '/',
        '/en/',
        '/humite/',
        '/en/humite/',
        '/humite/getting-started',
        '/en/humite/architecture',
      ];

      for (const route of samples) {
        page.clearDiagnostics();
        const res = await page.goto(`${origin}${route}`);
        assertEqual(res.status, 200, `GET ${route}`);
        await new Promise(r => setTimeout(r, 150));
        assertEqual(page.consoleErrors().length, 0, `${route} consoleErrors: ${JSON.stringify(page.consoleErrors())}`);
        assertEqual(page.pageErrors().length, 0, `${route} pageErrors: ${JSON.stringify(page.pageErrors())}`);
        assertEqual(page.failedRequests().length, 0, `${route} failedRequests: ${JSON.stringify(page.failedRequests())}`);
      }
    },
  }),
];
