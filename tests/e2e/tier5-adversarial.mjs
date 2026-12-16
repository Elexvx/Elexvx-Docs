import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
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
  ALL_DOC_ROUTES,
  ALL_ROUTES,
  LOCAL_STORAGE_KEYS,
  ROOT_DIR,
  VIEWPORTS,
  distHtmlCandidates,
} from './lib/constants.mjs';

function resolveExistingDistHtml(route) {
  const distDir = path.join(ROOT_DIR, 'dist');
  for (const rel of distHtmlCandidates(route)) {
    const candidate = path.join(distDir, rel);
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

export const tier5Tests = [
  defineTest({
    id: 'T5-1',
    tier: 5,
    feature: 'F3/G1/G8/G13/G16 SearchDialog Adversarial',
    name: 'SearchDialog stays interactive & centered from frame 0 across repeated opens + mobile 390x844, handles Meta+K + multi-word query, and recovers from 500 error',
    fn: async ({ getServerOrigin, getPage, newIsolatedPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.desktop);
      page.clearDiagnostics();
      await page.goto(`${origin}/`);

      const checkFrame0 = async (label, vpWidth, vpHeight) => {
        const immediate = await page.evaluate(() => {
          const dlg = document.querySelector('[role="dialog"]');
          const input = document.querySelector('[role="dialog"] input');
          const dlgRect = dlg.getBoundingClientRect();
          const inRect = input.getBoundingClientRect();
          const cx = inRect.left + inRect.width / 2;
          const cy = inRect.top + inRect.height / 2;
          const hit = document.elementFromPoint(cx, cy);
          return {
            innerWidth: window.innerWidth,
            innerHeight: window.innerHeight,
            left: dlgRect.left,
            right: dlgRect.right,
            top: dlgRect.top,
            bottom: dlgRect.bottom,
            width: dlgRect.width,
            computedPE: getComputedStyle(dlg).pointerEvents,
            centerDelta: Math.abs((dlgRect.left + dlgRect.right) / 2 - window.innerWidth / 2),
            hitInsideDialog: Boolean(hit && dlg.contains(hit)),
            hitSlot: hit?.getAttribute('data-slot') || hit?.tagName || '',
          };
        });
        assertEqual(immediate.computedPE, 'auto', `${label}: [role="dialog"] must have pointer-events: auto on frame 0`);
        assertLessThanOrEqual(immediate.right, vpWidth, `${label}: SearchDialog must not overflow right viewport on open`);
        assert(immediate.left >= 0, `${label}: SearchDialog left must be >= 0 on open, got ${immediate.left}`);
        assert(immediate.top >= 0, `${label}: SearchDialog top must be >= 0 on open, got ${immediate.top}`);
        assertLessThanOrEqual(immediate.bottom, vpHeight, `${label}: SearchDialog bottom must fit viewport height`);
        assertLessThanOrEqual(immediate.centerDelta, 24, `${label}: SearchDialog must be horizontally centered immediately on open (delta=${immediate.centerDelta})`);
        assert(immediate.hitInsideDialog, `${label}: Element at input center must be inside [role="dialog"], got ${immediate.hitSlot}`);
      };

      // Verify frame-0 interactivity across 3 repeated open/close cycles
      for (let cycle = 1; cycle <= 3; cycle += 1) {
        await page.pressKey('k', { modifiers: ['Meta'] });
        await page.waitForSelector('[role="dialog"] input', { visible: true, timeout: 6000 });
        await checkFrame0(`desktop-cycle-${cycle}`, VIEWPORTS.desktop.width, VIEWPORTS.desktop.height);

        if (cycle === 1) {
          // Click input immediately and type multi-word query "阅读器 笔记"
          await page.click('[role="dialog"] input');
          const activeIsInput = await page.evaluate(() => document.activeElement?.matches('[role="dialog"] input'));
          assert(activeIsInput, 'Clicking [role="dialog"] input immediately after open must focus input (not DialogOverlay)');

          await page.clearAndType('[role="dialog"] input', '阅读器 笔记');
          await page.waitForFunction(
            () => {
              const opts = Array.from(document.querySelectorAll('[role="dialog"] [role="option"]'));
              return opts.length > 0 && opts.some(el => (el.id || '').includes('reader-and-notes') || (el.textContent || '').includes('笔记'));
            },
            { timeout: 8000 },
          );
        }

        await page.pressKey('Escape');
        await page.waitForFunction(() => !document.querySelector('[role="dialog"]'), { timeout: 6000 });
      }

      // Mobile 390x844 SearchDialog geometry + frame-0 clickability
      await page.setViewport(VIEWPORTS.mobile);
      await page.click('.header-search');
      await page.waitForSelector('[role="dialog"] input', { visible: true, timeout: 6000 });
      await checkFrame0('mobile-390x844', VIEWPORTS.mobile.width, VIEWPORTS.mobile.height);
      await page.pressKey('Escape');
      await page.waitForFunction(() => !document.querySelector('[role="dialog"]'), { timeout: 6000 });
      assertEqual(page.pageErrors().length, 0, `T5-1 pageErrors: ${JSON.stringify(page.pageErrors())}`);

      // Isolated page with HTTP 500 on /api/search handles failure safely without uncaught pageErrors
      const errPage = await newIsolatedPage();
      await errPage.evaluateOnNewDocument(() => {
        const origFetch = window.fetch.bind(window);
        window.fetch = (input, init) => {
          const url = typeof input === 'string' ? input : input?.url || '';
          if (url.includes('/api/search')) {
            return Promise.resolve(new Response('Server Error', { status: 500 }));
          }
          return origFetch(input, init);
        };
      });
      await errPage.setViewport(VIEWPORTS.desktop);
      await errPage.goto(`${origin}/en/`);
      await errPage.pressKey('k', { modifiers: ['Control'] });
      await errPage.waitForSelector('[role="dialog"] input', { visible: true, timeout: 6000 });
      await errPage.clearAndType('[role="dialog"] input', 'vault');
      await errPage.waitForFunction(
        () => (document.querySelector('[role="dialog"] [role="status"]')?.textContent || '').includes('Search failed'),
        { timeout: 8000 },
      );
      await errPage.pressKey('Escape');
      await errPage.waitForFunction(() => !document.querySelector('[role="dialog"]'), { timeout: 6000 });
      assertEqual(errPage.pageErrors().length, 0, 'Search index 500 error must not throw uncaught pageErrors');

      // Fresh isolated page recovers with HTTP 200 and matches "vault"
      const okPage = await newIsolatedPage();
      await okPage.setViewport(VIEWPORTS.desktop);
      await okPage.goto(`${origin}/en/`);
      await okPage.pressKey('k', { modifiers: ['Control'] });
      await okPage.waitForSelector('[role="dialog"] input', { visible: true, timeout: 8000 });
      await okPage.clearAndType('[role="dialog"] input', 'vault');
      await okPage.waitForFunction(
        () => {
          const opts = Array.from(document.querySelectorAll('[role="dialog"] [role="option"]'));
          return opts.some(el => (el.id || '').includes('articles-and-vault') || /vault/i.test(el.textContent || ''));
        },
        { timeout: 8000 },
      );
      assertEqual(okPage.pageErrors().length, 0, 'Recovered search page must have 0 pageErrors');
    },
  }),

  defineTest({
    id: 'T5-2',
    tier: 5,
    feature: 'F4/G2/G14 Route Scroll Restoration',
    name: 'useRouteScroll preserves scrollY across client navigation, restores on history.back(), and ignores same-path #hash popstate when !window.navigation',
    fn: async ({ getServerOrigin, getPage, newIsolatedPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.desktop);
      page.clearDiagnostics();

      await page.goto(`${origin}/humite/getting-started`);
      await page.waitForFunction(() => window.history.scrollRestoration === 'manual', { timeout: 5000 });
      const maxScroll = await page.evaluate(
        () => document.documentElement.scrollHeight - window.innerHeight,
      );
      assertGreaterThan(maxScroll, 600, '/humite/getting-started must be scrollable beyond 600px');

      await page.evaluate(() => window.scrollTo({ top: 500, behavior: 'instant' }));
      await page.waitForFunction(() => Math.abs(window.scrollY - 500) <= 10, { timeout: 5000 });
      // Allow passive scroll listener to record position
      await new Promise(r => setTimeout(r, 80));

      await page.click('#nd-sidebar a[href*="/humite/user-guide"], .doc-sidebar a[href*="/humite/user-guide"]');
      await page.waitForFunction(
        () => window.location.pathname.includes('/humite/user-guide') && window.scrollY < 50,
        { timeout: 10000 },
      );

      await page.evaluate(() => window.history.back());
      await page.waitForFunction(
        () => window.location.pathname.includes('/humite/getting-started') && window.scrollY >= 400,
        { timeout: 10000 },
      );

      const restoredY = await page.evaluate(() => window.scrollY);
      assert(restoredY >= 400 && restoredY <= 560, `Expected restored scrollY ~500 after history.back(), got ${restoredY}`);
      assertEqual(page.pageErrors().length, 0, `T5-2 pageErrors: ${JSON.stringify(page.pageErrors())}`);

      // Non-Chromium fallback (!window.navigation): same-pathname #hash popstate must NOT poison next forward <Link>
      const nonNavPage = await newIsolatedPage();
      await nonNavPage.evaluateOnNewDocument(() => {
        Object.defineProperty(window, 'navigation', {
          configurable: true,
          value: undefined,
        });
      });
      await nonNavPage.setViewport(VIEWPORTS.desktop);
      await nonNavPage.goto(`${origin}/humite/user-guide`);
      await nonNavPage.waitForFunction(() => window.history.scrollRestoration === 'manual', { timeout: 5000 });

      for (let cycle = 1; cycle <= 5; cycle += 1) {
        await nonNavPage.evaluate(() => window.scrollTo({ top: 500, behavior: 'instant' }));
        await nonNavPage.waitForFunction(() => Math.abs(window.scrollY - 500) <= 10, { timeout: 5000 });
        await new Promise(r => setTimeout(r, 80));

        await nonNavPage.click('#nd-sidebar a[href*="/humite/getting-started"], .doc-sidebar a[href*="/humite/getting-started"]');
        await nonNavPage.waitForFunction(
          () => window.location.pathname.includes('/humite/getting-started'),
          { timeout: 10000 },
        );
        await new Promise(r => setTimeout(r, 160));
        const gsY = await nonNavPage.evaluate(() => window.scrollY);
        assertLessThanOrEqual(
          gsY,
          2,
          `Cycle ${cycle}: forward <Link> to /humite/getting-started must settle at top (<=2), got ${gsY}`,
        );

        await nonNavPage.click('#nd-toc a[href^="#"], .page-outline a[href^="#"]');
        await nonNavPage.waitForFunction(() => window.location.hash.length > 1, { timeout: 5000 });

        await nonNavPage.evaluate(() => window.history.back());
        await nonNavPage.waitForFunction(
          () => window.location.pathname.includes('/humite/getting-started') && window.location.hash === '',
          { timeout: 5000 },
        );

        await nonNavPage.click('#nd-sidebar a[href*="/humite/user-guide"], .doc-sidebar a[href*="/humite/user-guide"]');
        await nonNavPage.waitForFunction(
          () => window.location.pathname.includes('/humite/user-guide'),
          { timeout: 10000 },
        );
        await new Promise(r => setTimeout(r, 160));
        const forwardY = await nonNavPage.evaluate(() => window.scrollY);
        assertLessThanOrEqual(
          forwardY,
          2,
          `Cycle ${cycle}: Non-Chromium #hash popstate must not restore stale scrollY on forward <Link> (<=2), got ${forwardY}`,
        );
      }
      assertEqual(nonNavPage.pageErrors().length, 0, `T5-2 non-Chromium pageErrors: ${JSON.stringify(nonNavPage.pageErrors())}`);
    },
  }),

  defineTest({
    id: 'T5-3',
    tier: 5,
    feature: 'F2/F3/G3/G7/G16 404 Bilingual Switch & Header Active Guard',
    name: 'EN 404 routes render English ErrorPage, SearchDialog, !isActive Header nav, and bidirectional EN<->ZH switch without errors',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.desktop);

      for (const badRoute of ['/en/nonexistent-404', '/en/humite/does-not-exist-404']) {
        page.clearDiagnostics();
        const res = await page.goto(`${origin}${badRoute}`);
        assertEqual(res.status, 404, `Expected HTTP 404 for ${badRoute}`);

        await page.waitForFunction(
          () =>
            document.documentElement.getAttribute('lang') === 'en' &&
            (document.querySelector('h1')?.textContent || '').includes('This page could not be found'),
          { timeout: 8000 },
        );

        const state = await page.evaluate(() => {
          const activeLinks = Array.from(document.querySelectorAll('header .desktop-nav a.is-active'))
            .map(a => a.textContent?.trim() || '');
          const actions = Array.from(document.querySelectorAll('.status-actions a'))
            .map(a => a.textContent?.trim() || '');
          return {
            activeLinks,
            actions,
            hasFooter: Boolean(document.querySelector('#site-footer')),
          };
        });

        assertEqual(state.activeLinks.length, 0, `${badRoute}: 404 Header must have zero .is-active links, got ${JSON.stringify(state.activeLinks)}`);
        assert(state.actions.includes('Return home'), `${badRoute}: English ErrorPage must show "Return home"`);
        assert(state.actions.includes('Browse docs'), `${badRoute}: English ErrorPage must show "Browse docs"`);
        assert(state.hasFooter, `${badRoute}: Footer must render on 404`);

        // Open SearchDialog on EN 404 page
        await page.pressKey('k', { modifiers: ['Control'] });
        await page.waitForSelector('[role="dialog"] input', { visible: true, timeout: 6000 });
        const searchPlaceholder = await page.evaluate(
          () => document.querySelector('[role="dialog"] input')?.getAttribute('placeholder') || '',
        );
        assertIncludes(searchPlaceholder, 'Search', `${badRoute}: SearchDialog must render English placeholder`);
        await page.pressKey('Escape');
        await page.waitForFunction(() => !document.querySelector('[role="dialog"]'), { timeout: 5000 });

        const unexpectedFailures = page.failedRequests().filter(
          req => !(req.status === 404 && req.url.includes(badRoute)),
        );
        const unexpectedConsole = page.consoleErrors().filter(msg => !msg.includes('404'));
        assertEqual(page.pageErrors().length, 0, `${badRoute} pageErrors: ${JSON.stringify(page.pageErrors())}`);
        assertEqual(unexpectedFailures.length, 0, `${badRoute} subresource failures: ${JSON.stringify(unexpectedFailures)}`);
        assertEqual(unexpectedConsole.length, 0, `${badRoute} console errors: ${JSON.stringify(unexpectedConsole)}`);
      }

      // LanguageSwitcher EN -> ZH on /en/nonexistent-404
      await page.goto(`${origin}/en/nonexistent-404`);
      await page.waitForFunction(() => document.documentElement.getAttribute('lang') === 'en', { timeout: 6000 });
      await page.click('header .language-trigger');
      await page.waitForFunction(
        () => Array.from(document.querySelectorAll('[role="menuitem"], .language-menu-item, [data-radix-popper-content-wrapper] button[lang]')).some(el => el.textContent?.includes('简体中文')),
        { timeout: 5000 },
      );
      await page.evaluate(() => {
        Array.from(document.querySelectorAll('[role="menuitem"], .language-menu-item, [data-radix-popper-content-wrapper] button[lang]'))
          .find(el => el.textContent?.includes('简体中文'))
          .click();
      });
      await page.waitForFunction(
        () =>
          window.location.pathname.replace(/\/$/, '') === '/nonexistent-404' &&
          document.documentElement.getAttribute('lang') === 'zh-CN' &&
          (document.querySelector('h1')?.textContent || '').includes('这一页，暂时找不到了'),
        { timeout: 10000 },
      );
      assertEqual(page.pageErrors().length, 0, 'EN->ZH 404 switch must have 0 pageErrors');

      // LanguageSwitcher ZH -> EN on /nonexistent-404
      await page.goto(`${origin}/nonexistent-404`);
      await page.waitForFunction(() => document.documentElement.getAttribute('lang') === 'zh-CN', { timeout: 6000 });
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
          window.location.pathname.replace(/\/$/, '') === '/en/nonexistent-404' &&
          document.documentElement.getAttribute('lang') === 'en' &&
          (document.querySelector('h1')?.textContent || '').includes('This page could not be found'),
        { timeout: 10000 },
      );
      assertEqual(page.pageErrors().length, 0, 'ZH->EN 404 switch must have 0 pageErrors');
    },
  }),

  defineTest({
    id: 'T5-4',
    tier: 5,
    feature: 'F1/F4/G7 Static Search API, 404.html & Hash Fragments',
    name: 'dist/api/search is valid JSON, dist/404.html valid, and all #hash fragment links across 48 routes resolve',
    fn: async () => {
      const apiSearchPath = path.join(ROOT_DIR, 'dist', 'api', 'search');
      assert(fs.existsSync(apiSearchPath), 'dist/api/search must exist');
      const apiSearch = JSON.parse(fs.readFileSync(apiSearchPath, 'utf8'));
      assertEqual(apiSearch.type, 'advanced', 'dist/api/search type');
      assertEqual(apiSearch.i18n, true, 'dist/api/search i18n flag');
      assertGreaterThan(
        apiSearch?.internalDocumentIDStore?.internalIdToId?.length || 0,
        50,
        'dist/api/search must index doc sections',
      );

      const html404Path = path.join(ROOT_DIR, 'dist', '404.html');
      assert(fs.existsSync(html404Path), 'dist/404.html must exist');
      const html404 = fs.readFileSync(html404Path, 'utf8');
      assertIncludes(html404, '404', 'dist/404.html must contain 404');
      assert(/<h1[\s>]/i.test(html404), 'dist/404.html must contain <h1>');
      assert(/noindex/i.test(html404), 'dist/404.html must contain noindex');

      // Validate all #hash fragment targets and directive-leak absence across all 46 routes
      const routeIds = new Map();
      const pendingChecks = [];
      const directiveLeaks = [];

      for (const route of ALL_ROUTES) {
        const htmlFile = resolveExistingDistHtml(route);
        assert(Boolean(htmlFile), `Missing dist HTML for ${route}`);
        const html = fs.readFileSync(htmlFile, 'utf8');
        const articleMatch = html.match(/<article\b[\s\S]*?<\/article>/);
        if (articleMatch && /<div><\/div>/.test(articleMatch[0])) {
          directiveLeaks.push(`${route}: empty <div></div> inside <article>`);
        }
        if (/\[\\?"\$\\?",\\?"div\\?",null,\{\}\]/.test(html)) {
          directiveLeaks.push(`${route}: empty RSC div payload ["$","div",null,{}]`);
        }
        const routeKey = route.replace(/\/$/, '') || '/';
        const ids = new Set();
        for (const m of html.matchAll(/\bid="([^"]+)"/g)) {
          ids.add(m[1]);
        }
        routeIds.set(routeKey, ids);

        for (const m of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
          const href = m[1];
          if (/^(?:https?:)?\/\//i.test(href) || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) {
            continue;
          }
          if (href.startsWith('#') && href.length > 1) {
            pendingChecks.push({ route, targetKey: routeKey, fragment: href.slice(1), href });
          } else if (href.startsWith('/') && href.includes('#')) {
            const [base, frag] = href.split('#');
            if (frag) {
              const targetKey = base.split('?')[0].replace(/\/$/, '') || '/';
              pendingChecks.push({ route, targetKey, fragment: frag, href });
            }
          }
        }
      }

      const brokenFragments = [];
      for (const item of pendingChecks) {
        if (item.targetKey === '/docs' || item.targetKey === '/en/docs') continue;
        const targetIds = routeIds.get(item.targetKey);
        if (!targetIds) continue;
        let decoded = item.fragment;
        try {
          decoded = decodeURIComponent(item.fragment);
        } catch {
          /* Keep literal if malformed. */
        }
        if (!targetIds.has(decoded) && !targetIds.has(item.fragment)) {
          brokenFragments.push(`${item.route}: ${item.href} (missing #${decoded} in ${item.targetKey})`);
        }
      }

      assertEqual(directiveLeaks.length, 0, `Directive leaks detected:\n${directiveLeaks.join('\n')}`);
      assertEqual(brokenFragments.length, 0, `Broken #hash fragments:\n${brokenFragments.join('\n')}`);
    },
  }),

  defineTest({
    id: 'T5-5',
    tier: 5,
    feature: 'F4/G8 Fumadocs CodeBlock & CopyPage Failure Fallbacks',
    name: 'Fumadocs CodeBlock copy works, and CopyPage clipboard/fetch 500 fallbacks show error state',
    fn: async ({ getServerOrigin, getPage, newIsolatedPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.grantClipboardPermissions(origin);
      await page.setViewport(VIEWPORTS.desktop);
      page.clearDiagnostics();

      await page.goto(`${origin}/humite/getting-started`);
      await page.waitForSelector('figure.shiki button', { visible: true, timeout: 6000 });
      await page.evaluate(() => navigator.clipboard?.writeText?.('').catch(() => {}));

      // Verify Fumadocs CodeBlock copy button updates data-checked and copies snippet
      const hasCopyTarget = await page.evaluate(() => {
        const pre = Array.from(document.querySelectorAll('article figure.shiki pre')).find(
          p => p.textContent?.includes('bash docker/deploy.sh') && !p.textContent?.includes('```'),
        );
        const btn = pre?.closest('figure.shiki')?.querySelector('button');
        if (!btn) return false;
        btn.setAttribute('data-e2e-copy-btn', '1');
        return true;
      });
      assert(hasCopyTarget, 'Fumadocs CodeBlock copy button for deploy.sh must exist');
      await page.click('[data-e2e-copy-btn="1"]');
      await page.waitForFunction(
        () => document.querySelector('[data-e2e-copy-btn="1"]')?.getAttribute('data-checked') === 'true',
        { timeout: 5000 },
      );
      const copiedText = await page.evaluate(() => navigator.clipboard.readText());
      assertIncludes(copiedText, 'bash docker/deploy.sh', 'Fumadocs CodeBlock copy must copy clean code text');
      assertEqual(page.pageErrors().length, 0, 'Fumadocs CodeBlock interactions must produce 0 pageErrors');

      // CopyPage clipboard rejection fallback (fetch 200 + writeText reject)
      const clipPage = await newIsolatedPage();
      await clipPage.setViewport(VIEWPORTS.desktop);
      await clipPage.goto(`${origin}/humite/getting-started`);
      await clipPage.evaluate(() => {
        const denyWrite = () => Promise.reject(new DOMException('Clipboard write denied', 'NotAllowedError'));
        if (navigator.clipboard) {
          try {
            Object.defineProperty(navigator.clipboard, 'writeText', {
              configurable: true,
              value: denyWrite,
            });
            return;
          } catch {
            // fall through to redefining navigator.clipboard
          }
        }
        Object.defineProperty(navigator, 'clipboard', {
          configurable: true,
          value: { writeText: denyWrite },
        });
      });
      await clipPage.click('#nd-toc .copy-page, .page-outline .copy-page');
      await clipPage.waitForFunction(
        () => (document.querySelector('#nd-toc .copy-page, .page-outline .copy-page')?.textContent || '').includes('复制失败，请重试'),
        { timeout: 6000 },
      );
      assertEqual(clipPage.pageErrors().length, 0, 'CopyPage clipboard rejection fallback must produce 0 pageErrors');

      // CopyPage fetch 500 fallback
      const errPage = await newIsolatedPage();
      await errPage.evaluateOnNewDocument(() => {
        const origFetch = window.fetch.bind(window);
        window.fetch = (input, init) => {
          const url = typeof input === 'string' ? input : input?.url || '';
          if (url.includes('/markdown/')) {
            return Promise.resolve(new Response('Server Error', { status: 500 }));
          }
          return origFetch(input, init);
        };
      });
      await errPage.setViewport(VIEWPORTS.desktop);
      await errPage.goto(`${origin}/humite/getting-started`);
      await errPage.click('#nd-toc .copy-page, .page-outline .copy-page');
      await errPage.waitForFunction(
        () => (document.querySelector('#nd-toc .copy-page, .page-outline .copy-page')?.textContent || '').includes('复制失败，请重试'),
        { timeout: 6000 },
      );
      assertEqual(errPage.pageErrors().length, 0, 'CopyPage fetch 500 fallback must produce 0 pageErrors');
    },
  }),

  defineTest({
    id: 'T5-6',
    tier: 5,
    feature: 'F3/F4/G9/G16 Header Active/Hover/Blur, Footer Accordion & Sidebar Scroll',
    name: 'Header .is-active is exclusive, DesktopMenuPanel opens on hover & closes on blur/<1024px resize, Footer accordion toggles, Sidebar scrolls independently',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.desktop);
      page.clearDiagnostics();

      // Header .is-active exclusivity across / and /humite/*
      for (const [route, expectedPrefix] of [
        ['/', '/'],
        ['/humite/getting-started', '/humite/'],
      ]) {
        await page.goto(`${origin}${route}`);
        const activeHrefs = await page.evaluate(() =>
          Array.from(document.querySelectorAll('header .desktop-nav a.is-active')).map(
            a => a.getAttribute('href') || '',
          ),
        );
        assertEqual(activeHrefs.length, 1, `${route}: expected exactly 1 .is-active nav link, got ${JSON.stringify(activeHrefs)}`);
        assert(
          expectedPrefix === '/'
            ? activeHrefs[0] === '/'
            : activeHrefs[0].includes(expectedPrefix),
          `${route}: expected active link to match ${expectedPrefix}, got ${activeHrefs[0]}`,
        );
      }

      await page.goto(`${origin}/`);
      await page.hover('header .desktop-nav a[href*="/humite/"]');
      await page.waitForSelector('#desktop-menu-panel.is-open', { visible: true, timeout: 6000 });
      await page.waitForFunction(
        () => (document.querySelector('#desktop-menu-panel .desktop-menu-group-label')?.textContent || '').includes('文档'),
        { timeout: 5000 },
      );

      await page.pointerMove(10, 600);
      await page.waitForFunction(() => !document.querySelector('#desktop-menu-panel.is-open'), { timeout: 6000 });

      // Header onBlur auto-close when focus leaves <header>
      await page.focus('header .desktop-nav a[href*="/humite/"]');
      await page.waitForSelector('#desktop-menu-panel.is-open', { visible: true, timeout: 6000 });
      await page.focus('a.landing-primary');
      await page.waitForFunction(() => !document.querySelector('#desktop-menu-panel.is-open'), { timeout: 6000 });

      // Reopen on hover then resize below 1024px -> must auto-close
      await page.hover('header .desktop-nav a[href*="/humite/"]');
      await page.waitForSelector('#desktop-menu-panel.is-open', { visible: true, timeout: 6000 });
      await page.setViewport({ width: 900, height: 720 });
      await page.waitForFunction(() => !document.querySelector('#desktop-menu-panel.is-open'), { timeout: 6000 });

      // Footer mobile accordion at 390x844
      await page.setViewport(VIEWPORTS.mobile);
      await page.waitForSelector('#site-footer .footer-group-toggle', { visible: true, timeout: 6000 });
      assertEqual(
        await page.evaluate(() => document.querySelector('#site-footer .footer-group-toggle')?.getAttribute('aria-expanded')),
        'false',
        'Footer mobile accordion must start collapsed',
      );
      await page.click('#site-footer .footer-group-toggle');
      await page.waitForFunction(
        () =>
          document.querySelector('#site-footer .footer-group-toggle')?.getAttribute('aria-expanded') === 'true' &&
          Boolean(document.querySelector('#site-footer .footer-column.is-expanded')),
        { timeout: 5000 },
      );
      await page.click('#site-footer .footer-group-toggle');
      await page.waitForFunction(
        () =>
          document.querySelector('#site-footer .footer-group-toggle')?.getAttribute('aria-expanded') === 'false' &&
          !document.querySelector('#site-footer .footer-column.is-expanded'),
        { timeout: 5000 },
      );

      // Sidebar independent scroll at 1280x500 on /humite/qa-checklist
      await page.setViewport({ width: 1280, height: 500 });
      await page.goto(`${origin}/humite/qa-checklist`);
      await page.waitForFunction(
        () => (document.querySelector('#nd-sidebar [data-radix-scroll-area-viewport], .doc-sidebar')?.scrollTop || 0) > 0,
        { timeout: 6000 },
      );
      const scrollState = await page.evaluate(() => ({
        sidebarScrollTop: document.querySelector('#nd-sidebar [data-radix-scroll-area-viewport], .doc-sidebar')?.scrollTop || 0,
        windowScrollY: window.scrollY,
      }));
      assertGreaterThan(scrollState.sidebarScrollTop, 0, 'Sidebar must scroll independently to reveal active item');
      assertEqual(scrollState.windowScrollY, 0, 'Sidebar auto-scroll must not disturb window.scrollY');
      assertEqual(page.pageErrors().length, 0, `T5-6 pageErrors: ${JSON.stringify(page.pageErrors())}`);
    },
  }),

  defineTest({
    id: 'T5-7',
    tier: 5,
    feature: 'F3/G9 MobileDrawer Escape Focus, Skip Link & Query Preservation',
    name: 'MobileDrawer Escape restores focus to .mobile-menu, .skip-link targets #main-content, LanguageSwitcher preserves ?tab=test',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      page.clearDiagnostics();

      // MobileDrawer Escape focus restore
      await page.setViewport(VIEWPORTS.mobile);
      await page.goto(`${origin}/humite/getting-started`);
      await page.click('.mobile-menu');
      await page.waitForSelector('#nd-sidebar-mobile[data-state="open"], .mobile-drawer', { visible: true, timeout: 6000 });
      await page.pressKey('Escape');
      await page.waitForFunction(() => !document.querySelector('#nd-sidebar-mobile[data-state="open"], .mobile-drawer'), { timeout: 6000 });
      const focusedClass = await page.evaluate(() => document.activeElement?.className || '');
      assertIncludes(focusedClass, 'mobile-menu', 'MobileDrawer Escape must restore focus to .mobile-menu');

      // .skip-link check + LanguageSwitcher ?tab=test preservation
      await page.setViewport(VIEWPORTS.desktop);
      await page.goto(`${origin}/humite/getting-started?tab=test`);
      const skipOk = await page.evaluate(() => {
        const skip = document.querySelector('a.skip-link');
        const main = document.querySelector('#main-content');
        return Boolean(skip && main && skip.getAttribute('href') === '#main-content');
      });
      assert(skipOk, '.skip-link must target #main-content');
      await page.focus('a.skip-link');
      assert(
        await page.evaluate(() => document.activeElement?.classList.contains('skip-link')),
        '.skip-link must be focusable',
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
        () => window.location.pathname.includes('/en/humite/getting-started'),
        { timeout: 10000 },
      );
      const finalSearch = await page.evaluate(() => window.location.search);
      assertEqual(finalSearch, '?tab=test', 'LanguageSwitcher must preserve query string ?tab=test');
      assertEqual(page.pageErrors().length, 0, `T5-7 pageErrors: ${JSON.stringify(page.pageErrors())}`);
    },
  }),

  defineTest({
    id: 'T5-8',
    tier: 5,
    feature: 'F2/F3/G10/G12 SignalHeroTitle Isolation, ElexvxMark Auto-Reset & localStorage Getter Denial',
    name: 'SignalHeroTitle isolates single letter hover & ignores touch, ElexvxMark auto-resets at 1600ms & onBlur, window.localStorage getter throw is safe',
    fn: async ({ getServerOrigin, getPage, newIsolatedPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.desktop);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      page.clearDiagnostics();
      await page.goto(`${origin}/`);

      // Touch pointerEvents must be no-op on both SignalHeroTitle and ElexvxMark
      await page.evaluate(() => {
        const letter = document.querySelector('.signal-title .signal-letter');
        const mark = document.querySelector('button.elexvx-mark');
        for (const el of [letter, mark]) {
          if (!el) continue;
          const r = el.getBoundingClientRect();
          const init = {
            bubbles: true,
            pointerType: 'touch',
            clientX: r.left + r.width / 2,
            clientY: r.top + r.height / 2,
          };
          el.dispatchEvent(new PointerEvent('pointerover', init));
          el.dispatchEvent(new PointerEvent('pointerenter', { ...init, bubbles: false }));
          el.dispatchEvent(new PointerEvent('pointermove', init));
        }
      });
      await new Promise(r => setTimeout(r, 100));
      const afterTouch = await page.evaluate(() => ({
        decodingCount: document.querySelectorAll('.signal-title .signal-letter.is-decoding').length,
        markExpr: document.querySelector('button.elexvx-mark')?.getAttribute('data-expression'),
      }));
      assertEqual(afterTouch.decodingCount, 0, 'SignalHeroTitle must ignore pointerType="touch"');
      assertEqual(afterTouch.markExpr, 'idle', 'ElexvxMark must ignore pointerType="touch"');

      // Single-letter hover isolation: hovering 1st letter activates ONLY 1 letter (all other 14 stay inactive)
      await page.hover('.signal-title .signal-letter:first-child');
      await page.waitForFunction(
        () => document.querySelectorAll('.signal-title .signal-letter.is-decoding[data-active="true"]').length === 1,
        { timeout: 3000 },
      );
      const isolatedHover = await page.evaluate(() => {
        const all = Array.from(document.querySelectorAll('.signal-title .signal-letter'));
        return {
          total: all.length,
          activeIndices: all.map((el, i) => (el.classList.contains('is-decoding') ? i : -1)).filter(i => i >= 0),
        };
      });
      assertEqual(isolatedHover.total, 15, 'SignalHeroTitle should render 15 letters');
      assertEqual(isolatedHover.activeIndices.length, 1, 'Only 1 letter should activate on single-letter hover');
      assertEqual(isolatedHover.activeIndices[0], 0, 'Hovered first letter (index 0) should be active');

      // Auto-restore after ~280ms even while pointer rests
      await page.waitForFunction(
        () => document.querySelectorAll('.signal-title .signal-letter.is-decoding').length === 0,
        { timeout: 3000 },
      );

      // Early pointerleave reset (~125ms LEAVE_RESET_MS, faster than 280ms auto-restore)
      await page.hover('.signal-title .signal-letter:nth-child(2)');
      await page.waitForFunction(
        () => document.querySelector('.signal-title .signal-letter:nth-child(2)')?.classList.contains('is-decoding'),
        { timeout: 3000 },
      );
      const leaveStart = Date.now();
      await page.pointerMove(10, 600);
      await page.waitForFunction(
        () => document.querySelectorAll('.signal-title .signal-letter.is-decoding').length === 0,
        { timeout: 2000, polling: 20 },
      );
      const leaveElapsed = Date.now() - leaveStart;
      assert(leaveElapsed < 270, `Expected early pointerleave reset (~125ms) before 280ms restore, took ${leaveElapsed}ms`);

      // ElexvxMark :focus-visible keyboard greeting (Tab onto button.elexvx-mark)
      await page.focus('a.landing-primary');
      await page.pressKey('Tab');
      await page.waitForFunction(
        () => {
          const mark = document.querySelector('button.elexvx-mark');
          const bubble = document.querySelector('.companion-bubble');
          const live = document.querySelector('.devday-character [role="status"]')?.textContent?.trim() || '';
          return Boolean(
            mark &&
              document.activeElement === mark &&
              mark.matches(':focus-visible') &&
              bubble?.getAttribute('data-visible') === 'true' &&
              live.length > 0,
          );
        },
        { timeout: 5000 },
      );
      await page.pressKey('Escape');
      await page.waitForFunction(
        () => document.querySelector('.companion-bubble')?.getAttribute('data-visible') === 'false',
        { timeout: 3000 },
      );

      // ElexvxMark hover -> click -> 1600ms auto-reset to curious while still hovering -> onBlur resets pose/idle
      await page.hover('button.elexvx-mark');
      await page.waitForFunction(
        () => document.querySelector('button.elexvx-mark')?.getAttribute('data-expression') === 'curious',
        { timeout: 3000 },
      );
      await page.click('button.elexvx-mark');
      const clickedExpr = await page.evaluate(
        () => document.querySelector('button.elexvx-mark')?.getAttribute('data-expression'),
      );
      assert(clickedExpr && clickedExpr !== 'idle' && clickedExpr !== 'curious', `Expected reaction expression, got ${clickedExpr}`);

      await page.waitForFunction(
        () => document.querySelector('button.elexvx-mark')?.getAttribute('data-expression') === 'curious',
        { timeout: 4000 },
      );

      // Move pointer within ElexvxMark so body/gaze transforms are active, then trigger onBlur directly without pointerleave
      const markRect = await page.hover('button.elexvx-mark');
      await page.pointerMove(markRect.x + markRect.width * 0.25, markRect.y);
      await page.waitForFunction(
        () => {
          const expr = document.querySelector('button.elexvx-mark')?.getAttribute('data-expression');
          const tf = document.querySelector('.companion-body')?.style.transform || '';
          return expr === 'curious' && Boolean(tf && tf !== 'none');
        },
        { timeout: 3000 },
      );
      await page.focus('button.elexvx-mark');
      await page.focus('a.landing-primary');
      await page.waitForFunction(
        () => document.querySelector('button.elexvx-mark')?.getAttribute('data-expression') === 'idle',
        { timeout: 3000 },
      );
      assertEqual(
        await page.evaluate(() => document.querySelector('.companion-body')?.style.transform || 'none'),
        'none',
        'ElexvxMark onBlur must reset companion-body transform to none',
      );
      assertEqual(page.pageErrors().length, 0, `T5-8 interaction pageErrors: ${JSON.stringify(page.pageErrors())}`);

      // Reduced-motion ElexvxMark: Enter/click still updates expression & aria-live speech bubble
      const rmPage = await newIsolatedPage();
      await rmPage.setViewport(VIEWPORTS.desktop);
      await rmPage.emulateMedia({ reducedMotion: 'reduce' });
      await rmPage.goto(`${origin}/`);
      await rmPage.focus('button.elexvx-mark');
      await rmPage.pressKey('Enter');
      await rmPage.waitForFunction(
        () => {
          const expr = document.querySelector('button.elexvx-mark')?.getAttribute('data-expression');
          const bubbleVisible = document.querySelector('.companion-bubble')?.getAttribute('data-visible');
          const liveText = document.querySelector('.devday-character [role="status"]')?.textContent?.trim() || '';
          return Boolean(expr && expr !== 'idle' && expr !== 'curious' && bubbleVisible === 'true' && liveText.length > 0);
        },
        { timeout: 5000 },
      );
      assertEqual(rmPage.pageErrors().length, 0, `T5-8 reduced-motion pageErrors: ${JSON.stringify(rmPage.pageErrors())}`);

      // window.localStorage getter denial
      const restrictedPage = await newIsolatedPage();
      await restrictedPage.evaluateOnNewDocument(() => {
        Object.defineProperty(window, 'localStorage', {
          configurable: true,
          get() {
            throw new DOMException('localStorage getter blocked', 'SecurityError');
          },
        });
      });
      await restrictedPage.setViewport(VIEWPORTS.desktop);
      await restrictedPage.goto(`${origin}/`);
      const restrictedInitial = await restrictedPage.evaluate(() => document.documentElement.dataset.theme);
      const restrictedNext = restrictedInitial === 'dark' ? 'light' : 'dark';
      await selectThemeMode(restrictedPage, restrictedNext);
      await restrictedPage.waitForFunction(
        expected => document.documentElement.dataset.theme === expected,
        { timeout: 5000 },
        restrictedNext,
      );
      await restrictedPage.pressKey('k', { modifiers: ['Control'] });
      await restrictedPage.waitForSelector('[role="dialog"] input', { visible: true, timeout: 6000 });
      await restrictedPage.clearAndType('[role="dialog"] input', '加密书库');
      await restrictedPage.waitForFunction(
        () => document.querySelectorAll('[role="dialog"] [role="option"]').length > 0,
        { timeout: 6000 },
      );
      assertEqual(restrictedPage.pageErrors().length, 0, `window.localStorage getter denial pageErrors: ${JSON.stringify(restrictedPage.pageErrors())}`);
      assertEqual(restrictedPage.consoleErrors().length, 0, `window.localStorage getter denial consoleErrors: ${JSON.stringify(restrictedPage.consoleErrors())}`);
    },
  }),

  defineTest({
    id: 'T5-9',
    tier: 5,
    feature: 'G5 Cross-Test Storage Isolation',
    name: 'Isolated browser contexts prevent localStorage theme/language leakage across sequential tests',
    fn: async ({ getServerOrigin, newIsolatedPage }) => {
      const origin = await getServerOrigin();

      const p1 = await newIsolatedPage();
      await p1.goto(`${origin}/`);
      const autoDefault = await p1.evaluate(() => document.documentElement.dataset.theme);
      const forcedOverride = autoDefault === 'dark' ? 'light' : 'dark';
      await p1.evaluate(
        ({ keys, override }) => {
          localStorage.setItem(keys.theme, override);
          localStorage.setItem(keys.language, 'en');
        },
        { keys: LOCAL_STORAGE_KEYS, override: forcedOverride },
      );
      await p1.reload();
      assertEqual(await p1.evaluate(() => document.documentElement.dataset.theme), forcedOverride, 'Page 1 manual override theme');
      await p1.close();

      const p2 = await newIsolatedPage();
      await p2.goto(`${origin}/`);
      const p2State = await p2.evaluate(keys => ({
        theme: document.documentElement.dataset.theme,
        mode: document.documentElement.dataset.themeMode,
        lsTheme: localStorage.getItem(keys.theme),
        lsLang: localStorage.getItem(keys.language),
      }), LOCAL_STORAGE_KEYS);
      assertEqual(p2State.mode, 'auto', 'Page 2 must start in default auto theme mode');
      assertEqual(p2State.theme, autoDefault, 'Page 2 must resolve clean auto theme without Page 1 override');
      assertEqual(p2State.lsTheme, null, 'Page 2 must NOT inherit Page 1 theme localStorage');
      assertEqual(p2State.lsLang, null, 'Page 2 must NOT inherit Page 1 language localStorage');
    },
  }),

  defineTest({
    id: 'T5-10',
    tier: 5,
    feature: 'G19/G20 Full-Route Hydration, Images, Directive Integrity & Mobile Overflow',
    name: 'All 48 routes hydrate with 0 errors/404s, all <article img> load, sidebar titles match doc <h1>, and all 42 docs pass 390x844 overflow check',
    timeoutMs: 120000,
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      const docRouteSet = new Set(ALL_DOC_ROUTES);

      await page.setViewport(VIEWPORTS.desktop);
      for (const route of ALL_ROUTES) {
        page.clearDiagnostics();
        const res = await page.goto(`${origin}${route}`);
        assertEqual(res.status, 200, `Desktop GET ${route}`);

        if (route === '/docs') {
          await page.waitForFunction(() => window.location.pathname.includes('/humite/'), { timeout: 10000 });
        } else if (route === '/en/docs') {
          await page.waitForFunction(() => window.location.pathname.includes('/en/humite/'), { timeout: 10000 });
        } else {
          await page.waitForFunction(() => document.readyState === 'complete', { timeout: 10000 });
          await new Promise(r => setTimeout(r, 60));

          if (docRouteSet.has(route)) {
            const audit = await page.evaluate(() => {
              const article = document.querySelector('article');
              const imgs = Array.from(document.querySelectorAll('article img')).map(img => ({
                src: img.getAttribute('src') || '',
                complete: img.complete,
                naturalWidth: img.naturalWidth,
              }));
              const emptyDivs = Array.from(document.querySelectorAll('article div')).filter(
                d => d.attributes.length === 0 && d.childNodes.length === 0,
              ).length;
              const docTitle =
                document.querySelector('#nd-page > .doc-page-title, main h1, h1')?.textContent?.trim() || '';
              const activeSidebarLink = document.querySelector('#nd-sidebar a[aria-current="page"]');
              const sidebarTitle = activeSidebarLink?.textContent?.trim() || '';
              return {
                hasArticle: Boolean(article),
                articleText: article?.textContent || '',
                brokenImgs: imgs.filter(i => !i.complete || i.naturalWidth <= 0),
                emptyDivs,
                docTitle,
                sidebarTitle,
              };
            });
            assert(audit.hasArticle, `${route}: missing <article> element`);
            assertEqual(audit.brokenImgs.length, 0, `${route}: broken <article img>: ${JSON.stringify(audit.brokenImgs)}`);
            assertEqual(audit.emptyDivs, 0, `${route}: found ${audit.emptyDivs} empty <div></div> inside <article>`);
            assert(Boolean(audit.docTitle), `${route}: missing document <h1> title`);
            assertEqual(
              audit.sidebarTitle,
              audit.docTitle,
              `${route}: left sidebar route title "${audit.sidebarTitle}" !== right document title "${audit.docTitle}"`,
            );

            if (route === '/en/humite/overview') {
              assertIncludes(audit.articleText, 'mapped 1:1 to the real books', `${route}: missing "1:1" prose`);
            }
            if (route === '/en/humite/catalog-and-upload') {
              assertIncludes(audit.articleText, '2:3 crop frame', `${route}: missing "2:3 crop frame" prose`);
            }
          }
        }

        assertEqual(page.pageErrors().length, 0, `Desktop ${route} pageErrors: ${JSON.stringify(page.pageErrors())}`);
        assertEqual(page.consoleErrors().length, 0, `Desktop ${route} consoleErrors: ${JSON.stringify(page.consoleErrors())}`);
        const sameOriginFailures = page.failedRequests().filter(req => req.url.startsWith(origin));
        assertEqual(sameOriginFailures.length, 0, `Desktop ${route} sameOriginFailures: ${JSON.stringify(sameOriginFailures)}`);
      }

      // Mobile 390x844 horizontal overflow & hydration audit across all 42 doc routes
      await page.setViewport(VIEWPORTS.mobile);
      for (const route of ALL_DOC_ROUTES) {
        page.clearDiagnostics();
        const res = await page.goto(`${origin}${route}`);
        assertEqual(res.status, 200, `Mobile GET ${route}`);
        await page.waitForFunction(() => document.readyState === 'complete', { timeout: 10000 });
        await new Promise(r => setTimeout(r, 50));

        const layout = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        assertLessThanOrEqual(
          layout.scrollWidth,
          layout.innerWidth,
          `Mobile 390x844 horizontal overflow on ${route}: scrollWidth=${layout.scrollWidth} > innerWidth=${layout.innerWidth}`,
        );
        assertEqual(page.pageErrors().length, 0, `Mobile ${route} pageErrors: ${JSON.stringify(page.pageErrors())}`);
        assertEqual(page.consoleErrors().length, 0, `Mobile ${route} consoleErrors: ${JSON.stringify(page.consoleErrors())}`);
        assertEqual(page.failedRequests().length, 0, `Mobile ${route} failedRequests: ${JSON.stringify(page.failedRequests())}`);
      }
    },
  }),

  defineTest({
    id: 'T5-11',
    tier: 5,
    feature: 'G21 Preview Server Resilience',
    name: 'scripts/preview.mjs serves 200 on /, returns 404 without crashing on malformed %E0%A4%A, null bytes, and path traversal',
    fn: async () => {
      const child = spawn(process.execPath, [path.join(ROOT_DIR, 'scripts', 'preview.mjs')], {
        cwd: ROOT_DIR,
        env: { ...process.env, PORT: '0' },
        stdio: ['ignore', 'pipe', 'pipe'],
      });

      const sendRawHttp = (port, rawPath) =>
        new Promise((resolve, reject) => {
          const req = http.request(
            {
              host: '127.0.0.1',
              port,
              path: rawPath,
              method: 'GET',
            },
            res => {
              const chunks = [];
              res.on('data', chunk => chunks.push(chunk));
              res.on('end', () => {
                resolve({
                  status: res.statusCode,
                  body: Buffer.concat(chunks).toString('utf8'),
                });
              });
            },
          );
          req.on('error', reject);
          req.end();
        });

      try {
        const stderrChunks = [];
        child.stderr.on('data', chunk => stderrChunks.push(chunk.toString('utf8')));

        const port = await new Promise((resolve, reject) => {
          let stdout = '';
          const timer = setTimeout(() => {
            reject(new Error(`Timed out waiting for preview.mjs to listen. stdout=${stdout} stderr=${stderrChunks.join('')}`));
          }, 8000);
          child.stdout.on('data', chunk => {
            stdout += chunk.toString('utf8');
            const m = /Serving dist\/ at http:\/\/127\.0\.0\.1:(\d+)\//.exec(stdout);
            if (m) {
              clearTimeout(timer);
              resolve(Number.parseInt(m[1], 10));
            }
          });
          child.once('exit', (code, signal) => {
            clearTimeout(timer);
            reject(new Error(`preview.mjs exited prematurely (code=${code}, signal=${signal}): ${stderrChunks.join('')}`));
          });
        });

        assertGreaterThan(port, 0, 'Ephemeral preview port must be > 0');
        assert(port !== 4173 && port !== 4175, `Test must use ephemeral port, got ${port}`);

        const homeRes = await sendRawHttp(port, '/');
        assertEqual(homeRes.status, 200, 'preview.mjs GET /');
        assertIncludes(homeRes.body, 'Elexvx', 'preview.mjs GET / body');

        for (const badPath of ['/%E0%A4%A', '/%00', '/../package.json', '/..%2Fpackage.json', '/..']) {
          const res = await sendRawHttp(port, badPath);
          assertEqual(res.status, 404, `preview.mjs GET ${badPath} must return 404`);
          assert(!res.body.includes('"project-atlas-docs"'), `preview.mjs GET ${badPath} must not leak package.json`);
          assertEqual(child.exitCode, null, `preview.mjs must remain alive after GET ${badPath}`);
        }

        const afterRes = await sendRawHttp(port, '/');
        assertEqual(afterRes.status, 200, 'preview.mjs GET / after adversarial requests');
      } finally {
        if (child.exitCode === null) {
          child.kill('SIGTERM');
          await new Promise(resolve => {
            const killTimer = setTimeout(() => {
              if (child.exitCode === null) child.kill('SIGKILL');
              resolve();
            }, 2000);
            child.once('exit', () => {
              clearTimeout(killTimer);
              resolve();
            });
          });
        }
      }

      // G23/B7: Invalid PORT values must fail cleanly with exit code 1 and clear error message (no RangeError stack trace)
      for (const badPort of ['abc', '-1', '70000', '1.5', '   ']) {
        const res = await new Promise((resolve, reject) => {
          const invalidChild = spawn(process.execPath, [path.join(ROOT_DIR, 'scripts', 'preview.mjs')], {
            cwd: ROOT_DIR,
            env: { ...process.env, PORT: badPort },
            stdio: ['ignore', 'pipe', 'pipe'],
          });
          let stdout = '';
          let stderr = '';
          invalidChild.stdout.on('data', chunk => {
            stdout += chunk.toString('utf8');
          });
          invalidChild.stderr.on('data', chunk => {
            stderr += chunk.toString('utf8');
          });
          const timer = setTimeout(() => {
            invalidChild.kill('SIGKILL');
            reject(new Error(`preview.mjs did not exit promptly for PORT="${badPort}"`));
          }, 5000);
          invalidChild.once('exit', code => {
            clearTimeout(timer);
            resolve({ code, stdout, stderr });
          });
        });

        assertEqual(res.code, 1, `preview.mjs with PORT="${badPort}" must exit with code 1, got ${res.code}`);
        assertIncludes(res.stderr, 'Invalid PORT', `preview.mjs with PORT="${badPort}" must log clear error`);
        assert(!res.stderr.includes('RangeError'), `preview.mjs with PORT="${badPort}" must not throw uncaught RangeError`);
      }
    },
  }),
];
