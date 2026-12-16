import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  assert,
  assertEqual,
  assertGreaterThan,
  assertIncludes,
  assertLessThanOrEqual,
  defineTest,
  selectThemeMode,
} from './lib/assertions.mjs';
import {
  DIAGRAM_ASSETS,
  LEGACY_FORBIDDEN_FILES,
  ROOT_DIR,
  SITE_ORIGIN,
  SITEMAP_ROUTES,
  VIEWPORTS,
} from './lib/constants.mjs';

export const tier4Tests = [
  defineTest({
    id: 'T4-1',
    tier: 4,
    feature: 'F2/F3/F4 Scenario 1: Chinese Developer Onboarding',
    name: 'User lands on /, triggers SignalHeroTitle & ElexvxMark, enters /humite/getting-started, copies code, and advances to user-guide',
    timeoutMs: 60000,
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.grantClipboardPermissions(origin);
      await page.setViewport(VIEWPORTS.desktop);
      page.clearDiagnostics();

      await page.goto(`${origin}/`);
      await page.hover('.signal-title .signal-letter');
      await page.waitForFunction(
        () => document.querySelectorAll('.signal-title .signal-letter.is-decoding[data-active="true"]').length > 0,
        { timeout: 5000 },
      );
      await page.click('button.elexvx-mark');
      await page.waitForFunction(
        () => {
          const expr = document.querySelector('button.elexvx-mark')?.getAttribute('data-expression');
          const live = document.querySelector('[role="status"][aria-live="polite"]')?.textContent?.trim() || '';
          return Boolean(expr && expr !== 'idle' && live.length > 0);
        },
        { timeout: 5000 },
      );
      const expr = await page.evaluate(() => document.querySelector('button.elexvx-mark')?.getAttribute('data-expression'));
      assert(expr && expr !== 'idle', `Expected ElexvxMark reaction, got ${expr}`);

      // Click primary CTA "浏览文档" -> /humite/
      await page.click('a.landing-primary');
      await page.waitForFunction(() => window.location.pathname.includes('/humite/'), { timeout: 10000 });

      // Navigate to getting-started via card or sidebar
      await page.click('a[href*="/humite/getting-started"]');
      await page.waitForFunction(() => window.location.pathname.includes('/humite/getting-started'), { timeout: 10000 });

      const h1 = await page.evaluate(() => document.querySelector('h1')?.textContent?.trim() || '');
      assert(h1.length > 0, 'getting-started must render non-empty <h1>');

      // Copy a code snippet and verify copied UI feedback or clipboard content
      await page.evaluate(() => navigator.clipboard?.writeText?.('').catch(() => {}));
      const copyInit = await page.evaluate(() => {
        const article = document.querySelector('article, main') || document.body;
        const pre = article.querySelector('pre');
        let btn = null;
        let cur = pre?.parentElement || null;
        while (cur && cur !== article) {
          const btns = Array.from(cur.querySelectorAll('button'));
          btn =
            btns.find(b =>
              /copy|copied|复制/i.test(
                `${b.getAttribute('aria-label') || ''} ${b.getAttribute('title') || ''} ${b.getAttribute('data-copied') || ''} ${b.className || ''} ${b.textContent || ''}`,
              ),
            ) || null;
          if (btn) break;
          cur = cur.parentElement;
        }
        if (!btn) return { found: false };
        const rawCode = (pre?.querySelector('code')?.textContent || pre?.textContent || '').trim();
        const expectedSnippet = rawCode
          .split('\n')
          .map(line => line.trim())
          .filter(line => line.length > 0)
          .sort((a, b) => b.length - a.length)[0] || '';
        btn.setAttribute('data-e2e-copy-target', 't4-1');
        const beforeHtml = btn.innerHTML;
        const beforeLabel = btn.getAttribute('aria-label') || '';
        const beforeTitle = btn.getAttribute('title') || '';
        const beforeText = btn.textContent || '';
        const beforeDataCopied = btn.getAttribute('data-copied') || '';
        const beforeDataChecked = btn.getAttribute('data-checked') || '';
        const beforeAriaPressed = btn.getAttribute('aria-pressed') || '';
        btn.click();
        return {
          found: true,
          expectedSnippet,
          beforeHtml,
          beforeLabel,
          beforeTitle,
          beforeText,
          beforeDataCopied,
          beforeDataChecked,
          beforeAriaPressed,
        };
      });
      assert(copyInit.found, 'Expected code block copy button on /humite/getting-started');

      const copyVerified = await page.evaluate(async init => {
        const btn = document.querySelector('[data-e2e-copy-target="t4-1"]');
        const hasUiFeedback = () => {
          if (!btn) return false;
          const label = btn.getAttribute('aria-label') || '';
          const title = btn.getAttribute('title') || '';
          const text = btn.textContent || '';
          const dataCopied = btn.getAttribute('data-copied') || '';
          const dataChecked = btn.getAttribute('data-checked') || '';
          const ariaPressed = btn.getAttribute('aria-pressed') || '';
          return (
            label !== init.beforeLabel ||
            title !== init.beforeTitle ||
            btn.innerHTML !== init.beforeHtml ||
            text !== init.beforeText ||
            dataCopied !== init.beforeDataCopied ||
            dataChecked !== init.beforeDataChecked ||
            ariaPressed !== init.beforeAriaPressed ||
            dataCopied === 'true' ||
            dataChecked === 'true' ||
            ariaPressed === 'true' ||
            /copied|已复制/i.test(`${label} ${title} ${text}`)
          );
        };

        const deadline = Date.now() + 1500;
        let uiChanged = hasUiFeedback();
        let clipboardText = null;
        let clipboardMatched = false;
        while (Date.now() < deadline) {
          uiChanged = hasUiFeedback();
          try {
            clipboardText = await navigator.clipboard.readText();
          } catch {
            clipboardText = null;
          }
          clipboardMatched =
            clipboardText !== null &&
            Boolean(init.expectedSnippet) &&
            clipboardText.includes(init.expectedSnippet);
          if (uiChanged && clipboardMatched) {
            break;
          }
          await new Promise(r => setTimeout(r, 60));
        }
        if (btn) btn.removeAttribute('data-e2e-copy-target');
        return { uiChanged, clipboardMatched };
      }, copyInit);
      assert(
        copyVerified.uiChanged && copyVerified.clipboardMatched,
        `Code block copy button must BOTH update UI feedback and copy snippet to clipboard (uiChanged=${copyVerified.uiChanged}, clipboardMatched=${copyVerified.clipboardMatched})`,
      );

      // Next pagination -> /humite/user-guide
      await page.click('#nd-page a[href*="/humite/user-guide"], .prev-next a[href*="/humite/user-guide"]');
      await page.waitForFunction(() => window.location.pathname.includes('/humite/user-guide'), { timeout: 10000 });

      assertEqual(page.consoleErrors().length, 0, `Scenario 1 consoleErrors: ${JSON.stringify(page.consoleErrors())}`);
      assertEqual(page.pageErrors().length, 0, `Scenario 1 pageErrors: ${JSON.stringify(page.pageErrors())}`);
      assertEqual(page.failedRequests().length, 0, `Scenario 1 failedRequests: ${JSON.stringify(page.failedRequests())}`);
    },
  }),

  defineTest({
    id: 'T4-2',
    tier: 4,
    feature: 'F1/F3/F4 Scenario 2: English Admin Auditing API & Permissions',
    name: 'User visits /docs redirect -> switches to EN -> searches "endpoints" -> inspects TOC & CopyPage on /en/humite/api-endpoints',
    timeoutMs: 60000,
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.grantClipboardPermissions(origin);
      await page.setViewport(VIEWPORTS.desktop);
      page.clearDiagnostics();

      await page.goto(`${origin}/docs`);
      await page.waitForFunction(
        () => window.location.pathname.includes('/humite/') && Boolean(document.querySelector('h1')?.textContent?.trim()),
        { timeout: 10000 },
      );

      await page.click('header .language-trigger');
      await page.waitForFunction(
        () => Array.from(document.querySelectorAll('[role="menuitem"], .language-menu-item, [data-radix-popper-content-wrapper] button[lang]')).some(el => el.textContent?.includes('English')),
        { timeout: 5000 },
      );
      await page.evaluate(() => {
        Array.from(document.querySelectorAll('[role="menuitem"], .language-menu-item, [data-radix-popper-content-wrapper] button[lang]'))
          .find(el => el.textContent?.includes('English'))
          .click();
      });
      await page.waitForFunction(
        () =>
          window.location.pathname.startsWith('/en/humite/') &&
          document.documentElement.getAttribute('lang') === 'en' &&
          Boolean(document.querySelector('h1')?.textContent?.trim()),
        { timeout: 10000 },
      );

      await page.pressKey('k', { modifiers: ['Control'] });
      await page.waitForSelector('[role="dialog"] input', { visible: true, timeout: 8000 });
      await page.clearAndType('[role="dialog"] input', 'endpoints');
      await page.waitForFunction(
        () => Boolean(document.querySelector('[role="dialog"] [role="option"][id*="api-endpoints"]')),
        { timeout: 8000 },
      );
      await page.evaluate(() => {
        const items = Array.from(document.querySelectorAll('[role="dialog"] [role="option"]'));
        const target =
          items.find(el => (el.id || '').includes('api-endpoints')) ||
          items.find(el => /endpoints/i.test(el.textContent || '')) ||
          items[0];
        target.click();
      });
      await page.waitForFunction(
        () =>
          !document.querySelector('[role="dialog"]') &&
          window.location.pathname.includes('/en/humite/api-endpoints') &&
          /endpoints/i.test(document.querySelector('h1')?.textContent || ''),
        { timeout: 10000 },
      );

      // Click TOC heading link if available
      const tocSelectors = [
        '#nd-toc',
        '.page-outline',
        'aside[aria-label*="目录"]',
        'aside[aria-label*="本页目录"]',
        'aside[aria-label*="On this page"]',
        '[aria-label*="On this page"]',
        'aside',
      ];
      const tocClickSelector = await page.evaluate(selectors => {
        for (const sel of selectors) {
          for (const container of document.querySelectorAll(sel)) {
            const link = container.querySelector('a[href^="#"]');
            const href = link?.getAttribute('href');
            if (href) {
              return `${sel} a[href="${CSS.escape(href)}"]`;
            }
          }
        }
        return null;
      }, tocSelectors);
      if (tocClickSelector) {
        await page.click(tocClickSelector);
      }

      // CopyPage
      await page.click('#nd-toc .copy-page, .page-outline .copy-page');
      await page.waitForFunction(
        () => {
          const btn = document.querySelector('#nd-toc .copy-page, .page-outline .copy-page');
          return btn && (btn.textContent?.includes('Copied') || btn.getAttribute('aria-label')?.includes('Copied'));
        },
        { timeout: 8000 },
      );

      assertEqual(page.consoleErrors().length, 0, `Scenario 2 consoleErrors: ${JSON.stringify(page.consoleErrors())}`);
      assertEqual(page.pageErrors().length, 0, `Scenario 2 pageErrors: ${JSON.stringify(page.pageErrors())}`);
      assertEqual(page.failedRequests().length, 0, `Scenario 2 failedRequests: ${JSON.stringify(page.failedRequests())}`);
    },
  }),

  defineTest({
    id: 'T4-3',
    tier: 4,
    feature: 'F2/F3/F4 Scenario 3: Mobile Reader Diagrams & Wide Tables',
    name: 'At 390x844, user navigates via MobileDrawer to /humite/architecture (10 SVGs loaded), /humite/permissions, and toggles Light mode',
    timeoutMs: 60000,
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.mobile);
      page.clearDiagnostics();

      await page.goto(`${origin}/`);
      await page.evaluate(() => localStorage.removeItem('elexvx-docs-theme'));
      await page.reload();
      assertLessThanOrEqual(
        await page.evaluate(() => document.documentElement.scrollWidth),
        390,
        'Home mobile overflow',
      );

      await page.click('.mobile-menu');
      await page.waitForSelector('.mobile-drawer a[href*="/humite/"]', { visible: true, timeout: 6000 });
      await new Promise(r => setTimeout(r, 350));
      await page.click('.mobile-drawer a[href*="/humite/"]');
      await page.waitForFunction(() => window.location.pathname.includes('/humite/'), { timeout: 10000 });

      await page.goto(`${origin}/humite/architecture`);
      await page.waitForFunction(
        () => {
          const imgs = Array.from(document.querySelectorAll('article img[src*="diagrams/"]'));
          return imgs.length >= 9 && imgs.every(img => img.complete && img.naturalWidth > 0);
        },
        { timeout: 10000 },
      );

      const archDiagrams = DIAGRAM_ASSETS.filter(d => !d.endsWith('/api-panorama.svg'));
      const diagramCheck = await page.evaluate(expectedDiagrams => {
        const imgs = Array.from(document.querySelectorAll('article img'));
        const loadedMap = new Map(imgs.map(img => [new URL(img.src).pathname, img.complete && img.naturalWidth > 0]));
        const missingOrBroken = expectedDiagrams.filter(d => !loadedMap.get(d));
        return {
          totalImgs: imgs.length,
          missingOrBroken,
          overflow: document.documentElement.scrollWidth > window.innerWidth,
        };
      }, archDiagrams);

      assertEqual(diagramCheck.missingOrBroken.length, 0, `Broken UML SVG diagrams on architecture: ${JSON.stringify(diagramCheck.missingOrBroken)}`);
      assert(!diagramCheck.overflow, 'Mobile /humite/architecture horizontal overflow');

      // Also verify the 10th diagram (api-panorama.svg) loads on /humite/api
      await page.goto(`${origin}/humite/api`);
      await page.waitForFunction(
        () => {
          const img = document.querySelector('article img[src*="api-panorama.svg"]');
          return Boolean(img && img.complete && img.naturalWidth > 0);
        },
        { timeout: 10000 },
      );
      const apiDiagramOk = await page.evaluate(() => {
        const img = document.querySelector('article img[src*="api-panorama.svg"]');
        return Boolean(img && img.complete && img.naturalWidth > 0);
      });
      assert(apiDiagramOk, 'api-panorama.svg must load on /humite/api');

      await page.goto(`${origin}/humite/permissions`);
      if ((await page.evaluate(() => document.documentElement.dataset.theme)) !== 'light') {
        await selectThemeMode(page, 'light');
      }
      await page.waitForFunction(() => document.documentElement.dataset.theme === 'light', { timeout: 5000 });
      const permOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      assert(!permOverflow, 'Mobile light /humite/permissions horizontal overflow');
      assertEqual(page.failedRequests().length, 0, `Scenario 3 failedRequests: ${JSON.stringify(page.failedRequests())}`);
    },
  }),

  defineTest({
    id: 'T4-4',
    tier: 4,
    feature: 'F3/F4 Scenario 4: Reader Following Docs Cards & Switching Locale',
    name: 'User starts on /humite/, follows Card to /humite/getting-started, verifies Shiki code block, and switches to EN',
    timeoutMs: 60000,
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.desktop);
      page.clearDiagnostics();

      await page.goto(`${origin}/humite/`);
      await page.click('article a[data-card][href*="/humite/getting-started"]');
      await page.waitForFunction(() => window.location.pathname.includes('/humite/getting-started'), { timeout: 10000 });
      await page.waitForSelector('article figure.shiki button', { visible: true, timeout: 6000 });

      await page.click('header .language-trigger');
      await page.waitForFunction(
        () => Array.from(document.querySelectorAll('[role="menuitem"], .language-menu-item, [data-radix-popper-content-wrapper] button[lang]')).some(el => el.textContent?.includes('English')),
        { timeout: 5000 },
      );
      await page.evaluate(() => {
        Array.from(document.querySelectorAll('[role="menuitem"], .language-menu-item, [data-radix-popper-content-wrapper] button[lang]'))
          .find(el => el.textContent?.includes('English'))
          .click();
      });
      await page.waitForFunction(() => window.location.pathname.includes('/en/humite/getting-started'), { timeout: 10000 });
      assertEqual(page.pageErrors().length, 0, `Scenario 4 pageErrors: ${JSON.stringify(page.pageErrors())}`);
    },
  }),

  defineTest({
    id: 'T4-5',
    tier: 4,
    feature: 'F2/F3/F4 Scenario 5: Lost Visitor Recovering from 404 via Footer',
    name: 'User hits 404 ErrorPage, toggles theme in Footer, verifies 站点地图 link, recovers to /humite/, and opens 文档 desktop menu',
    timeoutMs: 60000,
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.desktop);
      await page.goto(`${origin}/`);
      await page.evaluate(() => localStorage.removeItem('elexvx-docs-theme'));
      page.clearDiagnostics();

      const res = await page.goto(`${origin}/humite/does-not-exist-404`);
      assertEqual(res.status, 404, '404 status');
      const unexpected404Failures = page.failedRequests().filter(
        req => !(req.status === 404 && req.url.includes('/humite/does-not-exist-404')),
      );
      const unexpected404Console = page.consoleErrors().filter(msg => !msg.includes('404'));
      assertEqual(unexpected404Console.length, 0, `Scenario 5 404-page consoleErrors: ${JSON.stringify(unexpected404Console)}`);
      assertEqual(page.pageErrors().length, 0, `Scenario 5 404-page pageErrors: ${JSON.stringify(page.pageErrors())}`);
      assertEqual(unexpected404Failures.length, 0, `Scenario 5 404-page subresource failedRequests: ${JSON.stringify(unexpected404Failures)}`);
      page.clearDiagnostics();

      const initialFooterTheme = await page.evaluate(() => document.documentElement.dataset.theme);
      const expectedFooterNext = initialFooterTheme === 'dark' ? 'light' : 'dark';
      await page.waitForSelector('#site-footer .footer-theme-toggle', { visible: true, timeout: 6000 });
      await selectThemeMode(page, expectedFooterNext, '#site-footer .footer-theme-toggle');
      await page.waitForFunction(
        expected => document.documentElement.dataset.theme === expected,
        { timeout: 5000 },
        expectedFooterNext,
      );

      const footerSitemapHref = await page.evaluate(
        () => document.querySelector('#site-footer a[href="/sitemap.xml"]')?.getAttribute('href') || '',
      );
      assertEqual(footerSitemapHref, '/sitemap.xml', 'Footer must preserve 站点地图 link');

      await page.click('.status-actions a[href*="/humite/"], main a[href*="/humite/"]');
      await page.waitForFunction(
        () =>
          window.location.pathname === '/humite/' &&
          !document.querySelector('.status-page') &&
          Boolean(document.querySelector('h1')?.textContent?.trim()),
        { timeout: 10000 },
      );

      await page.focus('header .desktop-nav a[href*="/humite/"]');
      await page.pressKey('ArrowDown');
      await page.waitForSelector('#desktop-menu-panel.is-open a[href*="/humite/"]', { visible: true, timeout: 6000 });
      await page.click('#desktop-menu-panel.is-open a[href*="/humite/"]');
      await page.waitForFunction(
        () =>
          window.location.pathname === '/humite/' &&
          Boolean(document.querySelector('h1')?.textContent?.trim()),
        { timeout: 10000 },
      );

      assertEqual(page.consoleErrors().length, 0, `Scenario 5 consoleErrors: ${JSON.stringify(page.consoleErrors())}`);
      assertEqual(page.pageErrors().length, 0, `Scenario 5 pageErrors: ${JSON.stringify(page.pageErrors())}`);
      assertEqual(page.failedRequests().length, 0, `Scenario 5 failedRequests: ${JSON.stringify(page.failedRequests())}`);
    },
  }),

  defineTest({
    id: 'T4-6',
    tier: 4,
    feature: 'F1/F4 Scenario 6: Static Export & Hosting Compliance Audit',
    name: 'pnpm check exits 0, .openai/hosting.json aligns with dist/, sitemap has 46 URLs, robots.txt valid, no llms*.txt',
    timeoutMs: 60000,
    fn: async () => {
      const hosting = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, '.openai', 'hosting.json'), 'utf8'));
      assertEqual(hosting?.static?.directory, 'dist', '.openai/hosting.json static directory');

      const out = execFileSync('pnpm', ['check'], {
        cwd: ROOT_DIR,
        encoding: 'utf8',
        timeout: 30000,
      });
      assertGreaterThan(out.trim().length, 0, 'pnpm check must output verification summary');

      const sitemap = fs.readFileSync(path.join(ROOT_DIR, 'dist', 'sitemap.xml'), 'utf8');
      const locs = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)).map(m => m[1].trim());
      assertEqual(locs.length, SITEMAP_ROUTES.length, 'dist/sitemap.xml URL count must match SITEMAP_ROUTES');

      const robots = fs.readFileSync(path.join(ROOT_DIR, 'dist', 'robots.txt'), 'utf8');
      assertIncludes(robots, `${SITE_ORIGIN}/sitemap.xml`, 'dist/robots.txt must reference sitemap.xml');

      for (const legacy of LEGACY_FORBIDDEN_FILES) {
        assert(!fs.existsSync(path.join(ROOT_DIR, 'dist', legacy)), `Legacy ${legacy} must not exist in dist/`);
      }
    },
  }),

  defineTest({
    id: 'T4-7',
    tier: 4,
    feature: 'Changelog Product Sync & Bilingual UI',
    name: 'Changelog renders product tabs, syncs live releases from GitHub, falls back cleanly on errors, and has zero mobile overflow',
    timeoutMs: 60000,
    fn: async ({ getServerOrigin, getPage, newIsolatedPage }) => {
      const origin = await getServerOrigin();
      const livePage = await newIsolatedPage();
      await livePage.setViewport(VIEWPORTS.desktop);

      await livePage.evaluateOnNewDocument(() => {
        const origFetch = window.fetch.bind(window);
        window.fetch = (input, init) => {
          const url = typeof input === 'string' ? input : input?.url || '';
          if (url.includes('api.github.com/repos/elexvx/Humite/releases')) {
            return Promise.resolve(
              new Response(
                JSON.stringify([
                  {
                    id: 999001,
                    tag_name: 'v1.1.0-test',
                    name: 'Humite v1.1.0 Test Release',
                    body: '### Highlights\n- **GitHub Sync Verified**: Dynamically rendered from GitHub Releases API.',
                    published_at: '2026-12-16T12:00:00Z',
                    html_url: 'https://github.com/elexvx/Humite/releases/tag/v1.1.0-test',
                    prerelease: false,
                    draft: false,
                    author: { login: 'elexvx-bot' },
                    assets: [
                      {
                        name: 'humite-linux-amd64.tar.gz',
                        browser_download_url: 'https://github.com/elexvx/Humite/releases/download/v1.1.0-test/humite-linux-amd64.tar.gz',
                        size: 2048000,
                        download_count: 1,
                      },
                    ],
                  },
                ]),
                { status: 200, headers: { 'Content-Type': 'application/json' } },
              ),
            );
          }
          return origFetch(input, init);
        };
      });

      const res = await livePage.goto(`${origin}/changelog/`);
      assertEqual(res.status, 200, 'GET /changelog/');
      await livePage.waitForFunction(
        () => document.body.innerText.includes('v1.1.0-test') && document.body.innerText.includes('已从 GitHub 实时同步'),
        { timeout: 10000 },
      );

      const zhState = await livePage.evaluate(() => ({
        h1: document.querySelector('h1')?.textContent?.trim() || '',
        activeNav: document.querySelector('header .desktop-nav a[aria-current="page"]')?.textContent?.trim() || '',
        tabCount: document.querySelectorAll('[role="tab"]').length,
        hasAssetChip: Boolean(document.querySelector('.changelog-asset-chip')),
      }));
      assertEqual(zhState.h1, '产品更新日志', 'ZH changelog <h1>');
      assertEqual(zhState.activeNav, '更新日志', 'Header active nav on /changelog/');
      assertGreaterThan(zhState.tabCount, 0, 'Product selector tabs must render');
      assert(zhState.hasAssetChip, 'Release asset chip should render from GitHub API payload');

      // Mobile 390x844 overflow check
      await livePage.setViewport(VIEWPORTS.mobile);
      const mobileOverflow = await livePage.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      assertLessThanOrEqual(
        mobileOverflow.scrollWidth,
        mobileOverflow.innerWidth,
        `Mobile 390x844 overflow on /changelog/: ${mobileOverflow.scrollWidth} > ${mobileOverflow.innerWidth}`,
      );

      // Verify English route + graceful 403/500 fallback without uncaught errors
      const fallbackPage = await getPage();
      await fallbackPage.setViewport(VIEWPORTS.desktop);
      await fallbackPage.evaluateOnNewDocument(() => {
        const origFetch = window.fetch.bind(window);
        window.fetch = (input, init) => {
          const url = typeof input === 'string' ? input : input?.url || '';
          if (url.includes('api.github.com') || url.includes('raw.githubusercontent.com')) {
            return Promise.resolve(new Response('rate limited', { status: 403 }));
          }
          return origFetch(input, init);
        };
      });

      const enRes = await fallbackPage.goto(`${origin}/en/changelog/`);
      assertEqual(enRes.status, 200, 'GET /en/changelog/');
      await fallbackPage.waitForFunction(
        () => document.documentElement.getAttribute('lang') === 'en' && document.body.innerText.includes('Product Changelog'),
        { timeout: 10000 },
      );
      const enHasSnapshot = await fallbackPage.evaluate(() => document.querySelectorAll('.changelog-entry').length > 0);
      assert(enHasSnapshot, 'English changelog must preserve pre-rendered snapshot on GitHub 403 fallback');
      assertEqual(fallbackPage.pageErrors().length, 0, `T4-7 fallback pageErrors: ${JSON.stringify(fallbackPage.pageErrors())}`);
    },
  }),
];
