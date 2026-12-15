import {
  assert,
  assertEqual,
  assertIncludes,
  assertLessThanOrEqual,
  defineTest,
  selectThemeMode,
} from './lib/assertions.mjs';
import { VIEWPORTS } from './lib/constants.mjs';
import { startDevServer } from './lib/dev-server.mjs';

export const tier3Tests = [
  defineTest({
    id: 'T3-1',
    tier: 3,
    feature: 'F2/F3 Pairwise: Light × EN × Homepage',
    name: 'Light theme + English locale persists on /en/ with light brand green & English ElexvxMark',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.desktop);
      await page.goto(`${origin}/`);

      // Start from manual dark so selecting manual light proves explicit override regardless of time of day
      await page.evaluate(() => localStorage.setItem('elexvx-docs-theme', 'dark'));
      await page.reload();
      await selectThemeMode(page, 'light');
      await page.waitForFunction(() => document.documentElement.dataset.theme === 'light', { timeout: 5000 });

      // Switch to EN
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
      await page.waitForFunction(() => window.location.pathname.startsWith('/en/'), { timeout: 10000 });
      await page.reload();

      const state = await page.evaluate(() => {
        const brand = document.querySelector('.signal-word-brand');
        return {
          theme: document.documentElement.dataset.theme,
          lang: document.documentElement.getAttribute('lang'),
          lightLogoDisplay: getComputedStyle(document.querySelector('header .logo-light')).display,
          brandColor: brand ? getComputedStyle(brand).color : '',
        };
      });

      assertEqual(state.theme, 'light', 'Light theme preserved on /en/ reload');
      assertEqual(state.lang, 'en', '<html lang="en"> on /en/');
      assert(state.lightLogoDisplay !== 'none', 'Light logo visible on /en/ in light mode');
      assert(
        state.brandColor === 'rgb(0, 138, 56)' || state.brandColor === 'rgb(4, 184, 76)',
        `Expected green brand accent, got ${state.brandColor}`,
      );

      await page.click('button.elexvx-mark');
      const liveText = await page.evaluate(
        () => document.querySelector('[role="status"][aria-live="polite"]')?.textContent?.trim() || '',
      );
      assert(/^[A-Za-z0-9\s.,!?'"’:+~…-]+$/.test(liveText) && liveText.length > 0, `Expected English companion copy, got "${liveText}"`);
    },
  }),

  defineTest({
    id: 'T3-2',
    tier: 3,
    feature: 'F3/F4 Pairwise: Light × Wide Table × Mobile',
    name: 'Wide reference table /humite/api-endpoints in light mode at 390x844 has zero page overflow',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.mobile);
      await page.goto(`${origin}/humite/api-endpoints`);
      await page.evaluate(() => localStorage.setItem('elexvx-docs-theme', 'light'));
      await page.reload();

      const state = await page.evaluate(() => ({
        theme: document.documentElement.dataset.theme,
        hasWide: Boolean(document.querySelector('.doc-wide-reference')),
        tablesCount: document.querySelectorAll('article table').length,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));

      assertEqual(state.theme, 'light', 'Light theme active on mobile wide table page');
      assert(state.hasWide, '.doc-wide-reference active on /humite/api-endpoints');
      assert(state.tablesCount > 0, 'Expected tables on /humite/api-endpoints');
      assertLessThanOrEqual(state.scrollWidth, state.innerWidth, 'Mobile light wide table overflow');
    },
  }),

  defineTest({
    id: 'T3-3',
    tier: 3,
    feature: 'F3/F4 Pairwise: Search × EN × Deep Navigation',
    name: 'Search Cmd/Ctrl+K on /en/humite/ navigates to /en/humite/deployment and updates sidebar active state',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.desktop);
      await page.goto(`${origin}/en/humite/`);

      await page.pressKey('k', { modifiers: ['Control'] });
      await page.waitForSelector('[role="dialog"] input', { visible: true, timeout: 8000 });
      await page.clearAndType('[role="dialog"] input', 'deployment');
      await page.waitForFunction(
        () => Boolean(document.querySelector('[role="dialog"] [role="option"][id*="deployment"]')),
        { timeout: 8000 },
      );

      // Select matching /en/humite/deployment result
      await page.click('[role="dialog"] [role="option"][id*="deployment"]');
      await page.waitForFunction(
        () => !document.querySelector('[role="dialog"]') && window.location.pathname.includes('/en/humite/deployment'),
        { timeout: 10000 },
      );

      const sidebarActive = await page.evaluate(() =>
        Array.from(document.querySelectorAll('#nd-sidebar a[aria-current="page"], .doc-sidebar a[aria-current="page"], aside a[aria-current="page"]'))
          .map(a => a.getAttribute('href') || ''),
      );
      assert(
        sidebarActive.some(href => href.includes('/en/humite/deployment')),
        `Sidebar must mark /en/humite/deployment active with aria-current="page", got ${JSON.stringify(sidebarActive)}`,
      );
    },
  }),

  defineTest({
    id: 'T3-4',
    tier: 3,
    feature: 'F3/F4 Pairwise: Mobile Drawer × Language Switcher × Docs',
    name: 'At 390x844 on /humite/user-guide, switching to EN updates MobileDrawer sidebar and navigates cleanly',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.mobile);
      await page.goto(`${origin}/humite/user-guide`);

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
      await page.waitForFunction(() => window.location.pathname.includes('/en/humite/user-guide'), { timeout: 10000 });

      await page.click('.mobile-menu');
      await page.waitForSelector('#nd-sidebar-mobile[data-state="open"], .mobile-drawer', { visible: true, timeout: 6000 });
      await page.evaluate(() => {
        const folderBtn = Array.from(document.querySelectorAll('#nd-sidebar-mobile button[aria-expanded]'))
          .find(el => el.textContent?.includes('Daily Features'));
        if (folderBtn && folderBtn.getAttribute('aria-expanded') === 'false') {
          folderBtn.click();
        }
      });
      await page.waitForSelector('#nd-sidebar-mobile a[href*="/en/humite/reader-and-notes"], .mobile-drawer a[href*="/en/humite/reader-and-notes"]', { visible: true, timeout: 6000 });
      await new Promise(r => setTimeout(r, 350));
      await page.click('#nd-sidebar-mobile a[href*="/en/humite/reader-and-notes"], .mobile-drawer a[href*="/en/humite/reader-and-notes"]');
      await page.waitForFunction(
        () =>
          window.location.pathname.includes('/en/humite/reader-and-notes') &&
          !document.querySelector('#nd-sidebar-mobile[data-state="open"], .mobile-drawer'),
        { timeout: 10000 },
      );
    },
  }),

  defineTest({
    id: 'T3-5',
    tier: 3,
    feature: 'F2/F3 Pairwise: Desktop Menu × Reduced Motion × Keyboard',
    name: 'Under prefers-reduced-motion: reduce, DesktopMenuPanel and ElexvxMark respond cleanly to keyboard',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.desktop);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`${origin}/`);

      await page.focus('header .desktop-nav a[href*="/humite/"]');
      await page.pressKey('ArrowDown');
      await page.waitForSelector('#desktop-menu-panel.is-open', { visible: true, timeout: 6000 });
      await page.pressKey('Escape');
      await page.waitForFunction(() => !document.querySelector('#desktop-menu-panel.is-open'), { timeout: 5000 });

      await page.focus('button.elexvx-mark');
      await page.pressKey('Enter');
      const mark = await page.evaluate(() => ({
        expr: document.querySelector('button.elexvx-mark')?.getAttribute('data-expression'),
        live: document.querySelector('[role="status"][aria-live="polite"]')?.textContent?.trim() || '',
      }));
      assert(mark.expr && mark.expr !== 'idle', `Expected ElexvxMark expression change on Enter, got ${mark.expr}`);
      assert(mark.live.length > 0, 'Expected aria-live update on keyboard activation');
      assertEqual(page.pageErrors().length, 0, 'Zero page errors in reduced-motion keyboard flow');
    },
  }),

  defineTest({
    id: 'T3-6',
    tier: 3,
    feature: 'F3 Pairwise: Restricted localStorage × Theme × Search',
    name: 'Theme toggle and SearchDialog function without uncaught errors when localStorage throws SecurityError',
    fn: async ({ getServerOrigin, newIsolatedPage }) => {
      const origin = await getServerOrigin();
      const page = await newIsolatedPage();
      await page.evaluateOnNewDocument(() => {
        const deny = () => {
          throw new DOMException('Storage disabled for test', 'SecurityError');
        };
        Object.defineProperty(Storage.prototype, 'getItem', { value: deny, configurable: true });
        Object.defineProperty(Storage.prototype, 'setItem', { value: deny, configurable: true });
        Object.defineProperty(Storage.prototype, 'removeItem', { value: deny, configurable: true });
        Object.defineProperty(Storage.prototype, 'clear', { value: deny, configurable: true });
      });

      await page.setViewport(VIEWPORTS.desktop);
      await page.goto(`${origin}/`);

      const beforeTheme = await page.evaluate(() => document.documentElement.dataset.theme);
      const expectedNext = beforeTheme === 'dark' ? 'light' : 'dark';
      await selectThemeMode(page, expectedNext);
      await page.waitForFunction(
        expected => document.documentElement.dataset.theme === expected,
        { timeout: 5000 },
        expectedNext,
      );

      await page.pressKey('k', { modifiers: ['Control'] });
      await page.waitForSelector('[role="dialog"] input', { visible: true, timeout: 8000 });
      await page.clearAndType('[role="dialog"] input', '加密书库');
      await page.waitForFunction(
        () => (document.querySelector('[role="dialog"]')?.innerText || '').includes('加密书库') &&
          document.querySelectorAll('[role="dialog"] [role="option"]').length > 0,
        { timeout: 8000 },
      );

      assertEqual(page.pageErrors().length, 0, `Uncaught pageErrors with restricted storage: ${JSON.stringify(page.pageErrors())}`);
      assertEqual(page.consoleErrors().length, 0, `Console errors with restricted storage: ${JSON.stringify(page.consoleErrors())}`);
    },
  }),

  defineTest({
    id: 'T3-7',
    tier: 3,
    feature: 'F1 Live Preview Server (127.0.0.1:4173 vs 4175)',
    name: 'Live pnpm dev serves /, /en/, /humite/ on 127.0.0.1:4173 with port 4175 closed and clean teardown',
    timeoutMs: 90000,
    fn: async ({ newIsolatedPage, options }) => {
      const dev = await startDevServer({ reuseDev: Boolean(options?.reuseDev) });
      try {
        assert(await dev.checkForbiddenPortClosed(), 'Replica port 4175 must NOT be listening while pnpm dev runs');
        const page = await newIsolatedPage();
        for (const route of ['/', '/en/', '/humite/']) {
          page.clearDiagnostics();
          const res = await page.goto(`${dev.origin}${route}`);
          assertEqual(res.status, 200, `Live dev GET ${route}`);
          await new Promise(r => setTimeout(r, 200));
          const info = await page.evaluate(() => ({
            hasH1: Boolean(document.querySelector('h1')?.textContent?.trim()),
            hasBanner: Boolean(document.querySelector('[data-devday-banner]')),
          }));
          assert(info.hasH1, `Live dev ${route} must render non-empty <h1>`);
          if (route === '/' || route === '/en/') {
            assert(info.hasBanner, `Live dev ${route} must render [data-devday-banner]`);
          }
          assertEqual(page.consoleErrors().length, 0, `Live dev ${route} consoleErrors: ${JSON.stringify(page.consoleErrors())}`);
          assertEqual(page.pageErrors().length, 0, `Live dev ${route} pageErrors: ${JSON.stringify(page.pageErrors())}`);
          assertEqual(page.failedRequests().length, 0, `Live dev ${route} failedRequests: ${JSON.stringify(page.failedRequests())}`);
        }
        assert(await dev.checkForbiddenPortClosed(), 'Replica port 4175 must stay closed after browsing pnpm dev');
      } finally {
        await dev.stop();
      }
    },
  }),
];
