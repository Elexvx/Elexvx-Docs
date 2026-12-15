import fs from 'node:fs';
import path from 'node:path';
import {
  assert,
  assertEqual,
  assertGreaterThan,
  assertIncludes,
  assertLessThanOrEqual,
  assertNotIncludes,
  defineTest,
  selectThemeMode,
} from './lib/assertions.mjs';
import {
  ALL_ROUTES,
  ELEXVX_REACTION_EXPRESSIONS,
  LEGACY_FORBIDDEN_FILES,
  LOCAL_STORAGE_KEYS,
  RAW_MARKDOWN_PATHS,
  ROOT_DIR,
  SITE_ORIGIN,
  SITEMAP_ROUTES,
  STATIC_ASSETS,
  VIEWPORTS,
  WIDE_REFERENCE_ROUTES,
} from './lib/constants.mjs';

export const tier2Tests = [
  defineTest({
    id: 'T2-R1',
    tier: 2,
    feature: 'F1 Toolchain & Build',
    name: 'All 45 static assets in dist/ return HTTP 200 with non-zero bytes',
    fn: async ({ getServerOrigin }) => {
      const origin = await getServerOrigin();
      const failures = [];
      for (const asset of STATIC_ASSETS) {
        const res = await fetch(`${origin}${asset}`);
        if (res.status !== 200) {
          failures.push(`${asset}: HTTP ${res.status}`);
          continue;
        }
        const buf = await res.arrayBuffer();
        if (buf.byteLength === 0) {
          failures.push(`${asset}: 0 bytes`);
        }
      }
      assertEqual(failures.length, 0, `Static asset HTTP failures:\n${failures.join('\n')}`);
    },
  }),

  defineTest({
    id: 'T2-R2',
    tier: 2,
    feature: 'F1 Toolchain & Build',
    name: 'All 48 raw markdown files /markdown/{zh,en}/...md return HTTP 200 with zero @rspress/core',
    fn: async ({ getServerOrigin }) => {
      const origin = await getServerOrigin();
      const failures = [];
      for (const mdPath of RAW_MARKDOWN_PATHS) {
        const res = await fetch(`${origin}${mdPath}`);
        if (res.status !== 200) {
          failures.push(`${mdPath}: HTTP ${res.status}`);
          continue;
        }
        const text = await res.text();
        if (!text.trim()) {
          failures.push(`${mdPath}: empty markdown`);
        }
        const stripped = text.replace(/```[\s\S]*?```/g, '');
        if (stripped.includes('@rspress/core')) {
          failures.push(`${mdPath}: still contains @rspress/core import outside code fences`);
        }
      }
      assertEqual(failures.length, 0, `Raw markdown export failures:\n${failures.join('\n')}`);
    },
  }),

  defineTest({
    id: 'T2-R3',
    tier: 2,
    feature: 'F1 Toolchain & Build',
    name: 'All internal <a href>, resolved relative links, and <img src> across all 52 routes return HTTP 200',
    timeoutMs: 60000,
    fn: async ({ getServerOrigin }) => {
      const origin = await getServerOrigin();
      const uniqueTargets = new Map();

      for (const route of ALL_ROUTES) {
        const res = await fetch(`${origin}${route}`);
        assertEqual(res.status, 200, `Route ${route} failed`);
        const html = await res.text();
        const base = new URL(route.endsWith('/') ? route : `${route}/`, origin);

        for (const m of html.matchAll(/<(?:a|img)\b[^>]*?\b(?:href|src)=["']([^"']+)["']/gi)) {
          const raw = m[1].trim();
          if (
            !raw ||
            raw.startsWith('#') ||
            raw.startsWith('http://') ||
            raw.startsWith('https://') ||
            raw.startsWith('//') ||
            raw.startsWith('mailto:') ||
            raw.startsWith('tel:') ||
            raw.startsWith('data:') ||
            raw.startsWith('javascript:')
          ) {
            continue;
          }
          // Ignore Next.js/Webpack runtime chunk preloads only if needed? No, those should also 200!
          const resolved = new URL(raw, base);
          if (resolved.origin !== origin) continue;
          const cleanPath = resolved.pathname;
          if (!uniqueTargets.has(cleanPath)) {
            uniqueTargets.set(cleanPath, route);
          }
        }
      }

      assertGreaterThan(uniqueTargets.size, 40, 'Expected >40 unique internal link/asset targets across 52 routes');
      const broken = [];
      for (const [targetPath, sourceRoute] of uniqueTargets) {
        const res = await fetch(`${origin}${targetPath}`);
        if (res.status !== 200) {
          broken.push(`${targetPath} (from ${sourceRoute}) -> HTTP ${res.status}`);
        }
      }
      assertEqual(broken.length, 0, `Broken internal links/images:\n${broken.join('\n')}`);
    },
  }),

  defineTest({
    id: 'T2-R4',
    tier: 2,
    feature: 'F1 Toolchain & Build',
    name: 'sitemap.xml contains exact 50 indexable routes with xhtml:link alternates and excludes /docs and /en/docs',
    fn: async ({ getServerOrigin }) => {
      const origin = await getServerOrigin();
      const res = await fetch(`${origin}/sitemap.xml`);
      assertEqual(res.status, 200, 'GET /sitemap.xml');
      const xml = await res.text();

      const locs = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g)).map(m => m[1].trim());
      assertEqual(locs.length, 50, `Expected 50 <loc> entries in sitemap.xml, got ${locs.length}`);
      assertIncludes(xml, 'xmlns:xhtml="http://www.w3.org/1999/xhtml"', 'sitemap.xml must declare xhtml namespace');
      assertIncludes(xml, 'hreflang="zh-CN"', 'sitemap.xml must include zh-CN xhtml:link alternates');
      assertIncludes(xml, 'hreflang="en"', 'sitemap.xml must include en xhtml:link alternates');

      for (const route of SITEMAP_ROUTES) {
        const expected = `${SITE_ORIGIN}${route}`;
        const found = locs.some(
          loc => loc === expected || loc === `${expected}/` || `${loc}/` === expected,
        );
        assert(found, `sitemap.xml missing ${expected}`);
      }

      assertNotIncludes(locs, `${SITE_ORIGIN}/docs`, 'sitemap.xml must exclude /docs');
      assertNotIncludes(locs, `${SITE_ORIGIN}/docs/`, 'sitemap.xml must exclude /docs/');
      assertNotIncludes(locs, `${SITE_ORIGIN}/en/docs`, 'sitemap.xml must exclude /en/docs');
      assertNotIncludes(locs, `${SITE_ORIGIN}/en/docs/`, 'sitemap.xml must exclude /en/docs/');
    },
  }),

  defineTest({
    id: 'T2-R5',
    tier: 2,
    feature: 'F1 Toolchain & Build',
    name: 'robots.txt references sitemap.xml and legacy llms*.txt files are 404 and unlinked',
    fn: async ({ getServerOrigin }) => {
      const origin = await getServerOrigin();
      const robotsRes = await fetch(`${origin}/robots.txt`);
      assertEqual(robotsRes.status, 200, 'GET /robots.txt');
      const robots = await robotsRes.text();
      assertIncludes(robots, `${SITE_ORIGIN}/sitemap.xml`, 'robots.txt must reference canonical sitemap.xml');

      for (const legacy of LEGACY_FORBIDDEN_FILES) {
        const res = await fetch(`${origin}/${legacy}`);
        assertEqual(res.status, 404, `Legacy file /${legacy} must return 404`);
      }

      for (const route of ['/', '/en/', '/humite/', '/en/humite/']) {
        const html = await (await fetch(`${origin}${route}`)).text();
        assert(!/llms(?:-full)?(?:\.en)?\.txt/i.test(html), `${route} must not link to llms*.txt`);
        assert(!/Markdown 索引|Markdown index/i.test(html), `${route} must not render removed Markdown index link`);
        assert(/rel=["']sitemap["'][^>]+href=["']\/sitemap\.xml["']/i.test(html), `${route} must emit <link rel="sitemap" href="/sitemap.xml">`);
      }
    },
  }),

  defineTest({
    id: 'T2-H1',
    tier: 2,
    feature: 'F2 Homepage & Brand UI',
    name: 'SignalHeroTitle reacts observably to pointer hover and restores cleanly on leave',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.desktop);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(`${origin}/`);

      const rect = await page.evaluate(() => {
        const el = document.querySelector('[data-signal-title], .signal-title');
        if (!el) return null;
        el.scrollIntoView({ block: 'center', behavior: 'instant' });
        const r = el.getBoundingClientRect();
        const spans = Array.from(el.querySelectorAll('span')).map(s => {
          const sr = s.getBoundingClientRect();
          return { x: sr.left + sr.width / 2, y: sr.top + sr.height / 2, w: sr.width };
        }).filter(s => s.w > 0 && s.w < 120);
        return {
          left: r.left,
          top: r.top,
          width: r.width,
          height: r.height,
          spans,
        };
      });
      assert(Boolean(rect && rect.width > 0), 'SignalHeroTitle bounding rect missing');

      const before = await page.evaluate(() => {
        const el = document.querySelector('[data-signal-title], .signal-title');
        return {
          html: el.innerHTML,
          text: el.textContent,
          phase: el.getAttribute('data-phase') || '',
        };
      });

      // Trigger hover on title and across individual letter spans (compatible with code-decode & typewriter variants)
      let observedChange = false;
      await page.evaluate(() => {
        const el = document.querySelector('[data-signal-title], .signal-title');
        window.__signalMutations = 0;
        const obs = new MutationObserver(() => {
          window.__signalMutations += 1;
        });
        obs.observe(el, { attributes: true, childList: true, subtree: true, characterData: true });
        window.__signalObs = obs;
      });

      await page.pointerMove(rect.left + 12, rect.top + rect.height / 2);
      for (const pt of (rect.spans.length ? rect.spans.slice(0, 6) : [{ x: rect.left + rect.width * 0.25, y: rect.top + rect.height / 2 }, { x: rect.left + rect.width * 0.75, y: rect.top + rect.height / 2 }])) {
        await page.pointerMove(pt.x, pt.y);
        await new Promise(r => setTimeout(r, 75));
      }

      const during = await page.evaluate(() => {
        const el = document.querySelector('[data-signal-title], .signal-title');
        const activeLetters = el.querySelectorAll('.signal-letter.is-decoding[data-active="true"][data-symbol]');
        return {
          mutations: window.__signalMutations || 0,
          activeCount: activeLetters.length,
          html: el.innerHTML,
          phase: el.getAttribute('data-phase') || '',
        };
      });

      // Move pointer away to trigger leave & restore
      await page.pointerMove(10, 10);
      await page.waitForFunction(
        () => document.querySelectorAll('.signal-title .signal-letter.is-decoding, .signal-title [data-active="true"]').length === 0,
        { timeout: 3000 },
      );

      const after = await page.evaluate(() => {
        window.__signalObs?.disconnect();
        const el = document.querySelector('[data-signal-title], .signal-title');
        const overflow = document.documentElement.scrollWidth > window.innerWidth;
        return {
          text: el.textContent?.replace(/\s+/g, ' ').trim() || '',
          activeCount: el.querySelectorAll('.signal-letter.is-decoding, [data-active="true"]').length,
          overflow,
        };
      });

      assertGreaterThan(during.activeCount, 0, 'SignalHeroTitle hover must activate .signal-letter.is-decoding[data-active="true"][data-symbol]');
      assertGreaterThan(during.mutations, 0, 'SignalHeroTitle hover must emit DOM mutations');
      assertEqual(after.activeCount, 0, 'SignalHeroTitle must clear all active decoding states after pointer leave');
      assertIncludes(after.text, 'Elexvx', 'SignalHeroTitle must restore readable brand text after pointer leave');
      assert(!after.overflow, 'SignalHeroTitle hover/restore must not cause horizontal overflow');
    },
  }),

  defineTest({
    id: 'T2-H2',
    tier: 2,
    feature: 'F2 Homepage & Brand UI',
    name: 'SignalHeroTitle under prefers-reduced-motion: reduce stays static on hover, readable, and error-free',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`${origin}/`);

      await page.hover('.signal-title .signal-letter');
      await new Promise(r => setTimeout(r, 120));

      const state = await page.evaluate(() => {
        const title = document.querySelector('[data-signal-title], .signal-title');
        const caret = document.querySelector('.signal-caret');
        return {
          text: title?.textContent?.replace(/\s+/g, ' ').trim() || '',
          activeCount: title?.querySelectorAll('.signal-letter.is-decoding, [data-active="true"]').length || 0,
          caretDisplay: caret ? getComputedStyle(caret).display : 'none',
          overflow: document.documentElement.scrollWidth > window.innerWidth,
        };
      });

      assertIncludes(state.text, 'Build with Elexvx', 'Reduced-motion title must display full readable text');
      assertEqual(state.activeCount, 0, 'Reduced-motion title must NOT animate letters on hover');
      assertEqual(state.caretDisplay, 'none', 'Caret should be hidden under prefers-reduced-motion: reduce');
      assert(!state.overflow, 'Reduced-motion homepage must not overflow horizontally');
      assertEqual(page.pageErrors().length, 0, 'Zero page errors under prefers-reduced-motion: reduce');
    },
  }),

  defineTest({
    id: 'T2-H3',
    tier: 2,
    feature: 'F2 Homepage & Brand UI',
    name: 'ElexvxMark hover & pointermove update expression="curious", bubble, and gaze/body transforms',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.desktop);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(`${origin}/`);

      const rect = await page.hover('button.elexvx-mark');
      await page.waitForFunction(
        () => document.querySelector('button.elexvx-mark')?.getAttribute('data-expression') === 'curious',
        { timeout: 5000 },
      );

      const bubbleVisible = await page.evaluate(() => {
        const bubble = document.querySelector('.companion-bubble');
        return Boolean(bubble && bubble.getAttribute('data-visible') === 'true' && bubble.textContent?.trim());
      });
      assert(bubbleVisible, 'Companion speech bubble must exist and show non-empty greeting on hover');

      // Move pointer to top-left then bottom-right quadrants of ElexvxMark
      await page.pointerMove(rect.x - rect.width * 0.35, rect.y - rect.height * 0.35);
      await new Promise(r => setTimeout(r, 60));
      const topLeft = await page.evaluate(() => ({
        body: document.querySelector('.companion-body')?.style.transform || '',
        gaze: document.querySelector('.companion-gaze')?.style.transform || '',
      }));

      await page.pointerMove(rect.x + rect.width * 0.35, rect.y + rect.height * 0.35);
      await new Promise(r => setTimeout(r, 60));
      const bottomRight = await page.evaluate(() => ({
        body: document.querySelector('.companion-body')?.style.transform || '',
        gaze: document.querySelector('.companion-gaze')?.style.transform || '',
      }));

      assert(topLeft.gaze !== '' && topLeft.gaze !== 'none', `Expected gaze transform on top-left hover, got "${topLeft.gaze}"`);
      assert(topLeft.gaze !== bottomRight.gaze, 'Expected .companion-gaze transform to differ across quadrants');
      assert(topLeft.body !== bottomRight.body, 'Expected .companion-body transform to differ across quadrants');

      // Pointer leave restores idle
      await page.pointerMove(10, 10);
      await page.waitForFunction(
        () => document.querySelector('button.elexvx-mark')?.getAttribute('data-expression') === 'idle',
        { timeout: 5000 },
      );
    },
  }),

  defineTest({
    id: 'T2-H4',
    tier: 2,
    feature: 'F2 Homepage & Brand UI',
    name: 'ElexvxMark rapid clicks cycle all 6 reaction expressions & Escape silences bubble',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.desktop);
      await page.goto(`${origin}/`);

      const observedExpressions = [];
      const observedLiveTexts = [];

      for (let i = 0; i < 6; i++) {
        await page.click('button.elexvx-mark');
        const state = await page.evaluate(() => ({
          expression: document.querySelector('button.elexvx-mark')?.getAttribute('data-expression'),
          live: document.querySelector('[role="status"][aria-live="polite"]')?.textContent?.trim() || '',
        }));
        observedExpressions.push(state.expression);
        observedLiveTexts.push(state.live);
      }

      assertEqual(
        JSON.stringify(observedExpressions),
        JSON.stringify(ELEXVX_REACTION_EXPRESSIONS),
        'Rapid click expressions cycle',
      );
      for (const txt of observedLiveTexts) {
        assert(txt.length > 0, 'Expected non-empty aria-live message after clicking ElexvxMark');
      }

      await page.focus('button.elexvx-mark');
      await page.pressKey('Escape');
      const afterEsc = await page.evaluate(() => ({
        bubbleVisible: document.querySelector('.companion-bubble')?.getAttribute('data-visible'),
        live: document.querySelector('[role="status"][aria-live="polite"]')?.textContent?.trim() || '',
      }));
      assertEqual(afterEsc.bubbleVisible, 'false', 'Escape must hide .companion-bubble');
      assertEqual(afterEsc.live, '', 'Escape must clear aria-live status');
    },
  }),

  defineTest({
    id: 'T2-H5',
    tier: 2,
    feature: 'F2 Homepage & Brand UI',
    name: 'Removed homepage sections stay absent and 320x568 / 390x844 have zero horizontal overflow',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();

      for (const vp of [VIEWPORTS.narrow, VIEWPORTS.mobile]) {
        await page.setViewport(vp);
        await page.goto(`${origin}/`);
        const layout = await page.evaluate(() => ({
          overviewGrid: document.querySelectorAll('.overview-grid').length,
          resources: document.querySelectorAll('.landing-resources').length,
          projectCards: document.querySelectorAll('#projects a, .landing-project').length,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        assertEqual(layout.overviewGrid, 0, '.overview-grid must remain removed');
        assertEqual(layout.resources, 0, '.landing-resources must remain removed');
        assertEqual(layout.projectCards, 1, 'Homepage should show 1 Humite project card');
        assertLessThanOrEqual(
          layout.scrollWidth,
          layout.innerWidth,
          `Homepage horizontal overflow at ${vp.width}x${vp.height}`,
        );
      }
    },
  }),

  defineTest({
    id: 'T2-S1',
    tier: 2,
    feature: 'F3 Global Shell & Nav',
    name: 'DesktopMenuPanel opens on 文档 (with no 资源 group), closes on Escape (restoring focus) & outside click, and Footer keeps 站点地图',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.desktop);
      await page.goto(`${origin}/`);

      const navCheck = await page.evaluate(() => ({
        navLabels: Array.from(document.querySelectorAll('header .desktop-nav a.nav-link')).map(a =>
          a.textContent?.trim(),
        ),
        hasMarkdownLink: Boolean(document.querySelector('a[href*="/markdown"]')),
        footerSitemapHref: document.querySelector('#site-footer a[href="/sitemap.xml"]')?.getAttribute('href') || '',
      }));
      assertEqual(navCheck.navLabels.length, 2, `Desktop nav must only have 首页 and 文档, got ${JSON.stringify(navCheck.navLabels)}`);
      assert(!navCheck.hasMarkdownLink, 'Removed /markdown guide link must not appear on homepage');
      assertEqual(navCheck.footerSitemapHref, '/sitemap.xml', 'Footer must keep 站点地图 link');

      // Focus 文档 link and press ArrowDown to open DesktopMenuPanel
      const docsNavSel = 'header .desktop-nav a[href*="/humite/"]';
      await page.focus(docsNavSel);
      await page.pressKey('ArrowDown');
      await page.waitForSelector('#desktop-menu-panel.is-open', { visible: true, timeout: 6000 });

      const firstPanelText = await page.evaluate(() => document.querySelector('#desktop-menu-panel')?.innerText || '');
      assertIncludes(firstPanelText, 'Humite', 'Docs panel must list Humite');

      // Escape closes and restores focus to trigger
      await page.pressKey('Escape');
      await page.waitForFunction(
        () => !document.querySelector('#desktop-menu-panel.is-open'),
        { timeout: 5000 },
      );
      const focusRestored = await page.evaluate(() =>
        document.activeElement?.getAttribute('href')?.includes('/humite/'),
      );
      assert(focusRestored, 'Escape must restore focus to triggering desktop nav link');

      // Re-open via ArrowDown then close on outside click
      await page.pressKey('ArrowDown');
      await page.waitForSelector('#desktop-menu-panel.is-open', { visible: true, timeout: 5000 });
      await page.clickAt(50, 500);
      await page.waitForFunction(
        () => !document.querySelector('#desktop-menu-panel.is-open'),
        { timeout: 5000 },
      );
    },
  }),

  defineTest({
    id: 'T2-S2',
    tier: 2,
    feature: 'F3 Global Shell & Nav',
    name: 'LanguageSwitcher preserves deep route (/humite/architecture <-> /en/humite/architecture) & localStorage',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.desktop);
      await page.goto(`${origin}/humite/architecture`);

      // Open header language switcher
      await page.click('header .language-trigger');
      await page.waitForFunction(
        () => Array.from(document.querySelectorAll('[role="menuitem"], .language-menu-item, [data-radix-popper-content-wrapper] button[lang]')).some(el => el.textContent?.includes('English')),
        { timeout: 5000 },
      );
      await page.evaluate(() => {
        const item = Array.from(document.querySelectorAll('[role="menuitem"], .language-menu-item, [data-radix-popper-content-wrapper] button[lang]')).find(el => el.textContent?.includes('English'));
        item.click();
      });

      await page.waitForFunction(() => window.location.pathname.startsWith('/en/humite/architecture'), { timeout: 10000 });
      const enState = await page.evaluate(() => ({
        lang: document.documentElement.getAttribute('lang'),
        stored: localStorage.getItem('elexvx-docs-language'),
      }));
      assertEqual(enState.lang, 'en', '<html lang> after switching to EN');
      assertEqual(enState.stored, 'en', `${LOCAL_STORAGE_KEYS.language} after switching to EN`);

      // Switch back to 中文
      await page.click('header .language-trigger');
      await page.waitForFunction(
        () => Array.from(document.querySelectorAll('[role="menuitem"], .language-menu-item, [data-radix-popper-content-wrapper] button[lang]')).some(el => el.textContent?.includes('简体中文')),
        { timeout: 5000 },
      );
      await page.evaluate(() => {
        const item = Array.from(document.querySelectorAll('[role="menuitem"], .language-menu-item, [data-radix-popper-content-wrapper] button[lang]')).find(el => el.textContent?.includes('简体中文'));
        item.click();
      });

      await page.waitForFunction(() => /^\/humite\/architecture/.test(window.location.pathname), { timeout: 10000 });
      const zhStored = await page.evaluate(() => localStorage.getItem('elexvx-docs-language'));
      assertEqual(zhStored, 'zh', `${LOCAL_STORAGE_KEYS.language} after switching back to ZH`);
    },
  }),

  defineTest({
    id: 'T2-S3',
    tier: 2,
    feature: 'F3 Global Shell & Nav',
    name: 'Theme switcher selects auto -> manual opposite -> manual solar -> auto, swaps logos, and survives reload',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.desktop);
      await page.goto(`${origin}/`);
      await page.evaluate(() => localStorage.removeItem('elexvx-docs-theme'));
      await page.reload();

      const initial = await page.evaluate(() => ({
        theme: document.documentElement.dataset.theme,
        mode: document.documentElement.dataset.themeMode,
      }));
      assertEqual(initial.mode, 'auto', 'Initial theme mode must be auto');
      const firstManual = initial.theme === 'dark' ? 'light' : 'dark';
      const secondManual = initial.theme;

      await selectThemeMode(page, firstManual);
      await page.waitForFunction(
        expected => document.documentElement.dataset.theme === expected && document.documentElement.dataset.themeMode === expected,
        { timeout: 5000 },
        firstManual,
      );

      const afterToggle = await page.evaluate(() => ({
        theme: document.documentElement.dataset.theme,
        stored: localStorage.getItem('elexvx-docs-theme'),
        lightLogoDisplay: getComputedStyle(document.querySelector('header .logo-light')).display,
        darkLogoDisplay: getComputedStyle(document.querySelector('header .logo-dark')).display,
      }));
      assertEqual(afterToggle.theme, firstManual, 'html[data-theme] after first toggle');
      assertEqual(afterToggle.stored, firstManual, `${LOCAL_STORAGE_KEYS.theme} after first toggle`);
      if (firstManual === 'light') {
        assert(afterToggle.lightLogoDisplay !== 'none', 'Light logo should be visible in light mode');
        assertEqual(afterToggle.darkLogoDisplay, 'none', 'Dark logo should be hidden in light mode');
      } else {
        assert(afterToggle.darkLogoDisplay !== 'none', 'Dark logo should be visible in dark mode');
        assertEqual(afterToggle.lightLogoDisplay, 'none', 'Light logo should be hidden in dark mode');
      }

      await page.reload();
      const afterReload = await page.evaluate(() => ({
        theme: document.documentElement.dataset.theme,
        mode: document.documentElement.dataset.themeMode,
        hasDarkClass: document.documentElement.classList.contains('dark'),
        stored: localStorage.getItem('elexvx-docs-theme'),
      }));
      assertEqual(afterReload.theme, firstManual, 'Manual theme must persist across reload');
      assertEqual(afterReload.mode, firstManual, 'Manual theme mode must persist across reload');
      assertEqual(afterReload.hasDarkClass, firstManual === 'dark', 'html.dark class must match persisted theme');
      assertEqual(afterReload.stored, firstManual, `${LOCAL_STORAGE_KEYS.theme} must persist after reload`);

      await selectThemeMode(page, secondManual);
      await page.waitForFunction(
        expected => document.documentElement.dataset.theme === expected && document.documentElement.dataset.themeMode === expected,
        { timeout: 5000 },
        secondManual,
      );
      assertEqual(
        await page.evaluate(() => localStorage.getItem('elexvx-docs-theme')),
        secondManual,
        'Second toggle must switch to opposite manual mode',
      );

      await selectThemeMode(page, 'auto');
      await page.waitForFunction(
        () => document.documentElement.dataset.themeMode === 'auto',
        { timeout: 5000 },
      );
      assertEqual(
        await page.evaluate(() => localStorage.getItem('elexvx-docs-theme')),
        null,
        'Third toggle must restore automatic sunrise/sunset mode',
      );
    },
  }),

  defineTest({
    id: 'T2-S4',
    tier: 2,
    feature: 'F3 Global Shell & Nav',
    name: 'SearchDialog handles empty, zh, en, XSS/regex special chars, and ArrowDown+Enter navigation',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.desktop);
      await page.goto(`${origin}/`);

      await page.pressKey('k', { modifiers: ['Control'] });
      await page.waitForSelector('[role="dialog"] input', { visible: true, timeout: 8000 });

      // Wait for default recommendation links or options
      await page.waitForFunction(() => {
        const status = document.querySelector('[role="dialog"] .search-status, [role="dialog"] [role="status"], [role="dialog"] [aria-live="polite"]')?.textContent || '';
        return status.includes('推荐') || status.includes('Start here') || document.querySelectorAll('[role="dialog"] [role="option"]').length > 0;
      }, { timeout: 10000 });

      // Special XSS chars must not inject <script>, and nonexistent query must return zero matches
      await page.clearAndType('[role="dialog"] input', '[.*+?^${}()|[]\\<script>alert(1)</script>');
      await new Promise(r => setTimeout(r, 250));
      const xssCheck = await page.evaluate(() => ({
        injectedScripts: document.querySelectorAll('[role="dialog"] script').length,
      }));
      assertEqual(xssCheck.injectedScripts, 0, 'Search query must not inject <script>');

      await page.clearAndType('[role="dialog"] input', 'zzzqxxnonexistent999');
      await page.waitForFunction(
        () => document.querySelectorAll('[role="dialog"] [role="option"]').length === 0,
        { timeout: 5000 },
      );

      // Chinese query "双引擎阅读器" -> Enter navigation
      await page.clearAndType('[role="dialog"] input', '双引擎阅读器');
      await page.waitForFunction(
        () => Boolean(document.querySelector('[role="dialog"] [role="option"][id*="reader-and-notes"]')),
        { timeout: 8000 },
      );
      await page.pressKey('Enter');
      await page.waitForFunction(
        () => !document.querySelector('[role="dialog"]') && window.location.pathname.includes('/humite/'),
        { timeout: 10000 },
      );
      const zhNavTitle = await page.evaluate(() => document.querySelector('h1')?.textContent?.trim() || '');
      assert(zhNavTitle.length > 0, 'Navigated ZH doc from SearchDialog must render non-empty <h1>');

      // English search on /en/
      await page.goto(`${origin}/en/`);
      await page.pressKey('k', { modifiers: ['Control'] });
      await page.waitForSelector('[role="dialog"] input', { visible: true, timeout: 8000 });
      await page.clearAndType('[role="dialog"] input', 'vault');
      await page.waitForFunction(
        () => {
          const opts = Array.from(document.querySelectorAll('[role="dialog"] [role="option"]'));
          return opts.length > 0 && opts.some(el => (el.id || '').includes('articles-and-vault') || /vault/i.test(el.textContent || ''));
        },
        { timeout: 8000 },
      );
      await page.pressKey('Escape');
    },
  }),

  defineTest({
    id: 'T2-S5',
    tier: 2,
    feature: 'F3 Global Shell & Nav',
    name: 'MobileDrawer at 390x844 opens, displays nav + sidebar, closes on navigation, zero overflow',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.mobile);
      await page.goto(`${origin}/humite/getting-started`);

      await page.click('.mobile-menu');
      await page.waitForSelector('#nd-sidebar-mobile[data-state="open"], .mobile-drawer, [role="dialog"]', { visible: true, timeout: 6000 });
      // Allow drawer slide-in animation to settle before measuring link coordinates
      await page.waitForFunction(() => {
        const el = document.querySelector('#nd-sidebar-mobile a[href*="/humite/user-guide"], .mobile-drawer a[href*="/humite/user-guide"]');
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.left >= 0 && r.right <= window.innerWidth;
      }, { timeout: 5000 });
      await new Promise(r => setTimeout(r, 350));

      const drawerInfo = await page.evaluate(() => {
        const drawer = document.querySelector('#nd-sidebar-mobile, .mobile-drawer, [role="dialog"]');
        const links = Array.from(drawer.querySelectorAll('a')).map(a => a.getAttribute('href') || '');
        const folders = drawer.querySelectorAll('[data-radix-scroll-area-viewport] button[aria-expanded]');
        return {
          linkCount: links.length,
          folderCount: folders.length,
          hasUserGuide: links.some(h => h.includes('/humite/user-guide')),
          overflow: document.documentElement.scrollWidth > window.innerWidth,
        };
      });

      assertGreaterThan(drawerInfo.linkCount, 6, 'Mobile drawer on doc page must include nav + active sidebar chapters');
      assertEqual(drawerInfo.folderCount, 5, 'Mobile drawer on Humite doc page must display 5 collapsible chapter groups');
      assert(drawerInfo.hasUserGuide, 'Mobile drawer must include /humite/user-guide link');
      assert(!drawerInfo.overflow, 'Mobile page must not horizontally overflow');

      await page.click('#nd-sidebar-mobile a[href*="/humite/user-guide"], .mobile-drawer a[href*="/humite/user-guide"]');
      await page.waitForFunction(
        () =>
          window.location.pathname.includes('/humite/user-guide') &&
          !document.querySelector('#nd-sidebar-mobile[data-state="open"], .mobile-drawer'),
        { timeout: 10000 },
      );
    },
  }),

  defineTest({
    id: 'T2-D1',
    tier: 2,
    feature: 'F4 Docs Layout & MDX',
    name: 'Sticky TOC click scrolls heading below 64px header and highlights active anchor',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.desktop);
      await page.goto(`${origin}/humite/getting-started`);

      const tocSelectors = [
        '#nd-toc',
        '.page-outline',
        'aside[aria-label*="目录"]',
        'aside[aria-label*="本页目录"]',
        'aside[aria-label*="On this page"]',
        '[aria-label*="On this page"]',
        'aside',
      ];
      const tocTarget = await page.evaluate(selectors => {
        for (const sel of selectors) {
          for (const container of document.querySelectorAll(sel)) {
            const links = Array.from(container.querySelectorAll('a[href^="#"]'));
            if (links.length > 0) {
              const chosen = links[2] || links[1] || links[0];
              const href = chosen.getAttribute('href');
              if (href) {
                return {
                  href,
                  index: links.indexOf(chosen),
                  clickSelector: `${sel} a[href="${CSS.escape(href)}"]`,
                };
              }
            }
          }
        }
        return null;
      }, tocSelectors);
      assert(Boolean(tocTarget && tocTarget.href), 'TOC must contain heading anchor links');

      await page.click(tocTarget.clickSelector);
      await page.waitForFunction(
        (selectors, href) => {
          for (const sel of selectors) {
            for (const container of document.querySelectorAll(sel)) {
              const link = Array.from(container.querySelectorAll('a[href^="#"]')).find(
                a => a.getAttribute('href') === href,
              );
              if (link) {
                return link.getAttribute('data-active') === 'true' || link.getAttribute('aria-current') === 'location';
              }
            }
          }
          return false;
        },
        { timeout: 6000 },
        tocSelectors,
        tocTarget.href,
      );

      const headingTop = await page.evaluate(href => {
        const id = decodeURIComponent(href.slice(1));
        const heading = document.getElementById(id);
        return heading ? heading.getBoundingClientRect().top : -999;
      }, tocTarget.href);

      assert(headingTop >= 60, `Target heading top (${headingTop}px) should clear 64px fixed header`);
    },
  }),

  defineTest({
    id: 'T2-D2',
    tier: 2,
    feature: 'F4 Docs Layout & MDX',
    name: 'CopyPage copies raw markdown on desktop & mobile and shows "已复制" / "Copied"',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.grantClipboardPermissions(origin);

      // Desktop Chinese doc
      await page.setViewport(VIEWPORTS.desktop);
      await page.goto(`${origin}/humite/getting-started`);
      await page.click('#nd-toc .copy-page, .page-outline .copy-page');
      await page.waitForFunction(
        () => {
          const btn = document.querySelector('#nd-toc .copy-page, .page-outline .copy-page');
          return btn && (btn.textContent?.includes('已复制') || btn.getAttribute('aria-label')?.includes('已复制'));
        },
        { timeout: 8000 },
      );

      const desktopClipboard = await page.evaluate(async () => {
        try {
          return await navigator.clipboard.readText();
        } catch {
          return null;
        }
      });
      assert(desktopClipboard !== null, 'Desktop CopyPage clipboard readText must succeed');
      assertIncludes(desktopClipboard, '# ', 'Copied ZH markdown must contain heading');

      // Mobile English doc (via Fumadocs native mobile TOC popover)
      await page.setViewport(VIEWPORTS.mobile);
      await page.goto(`${origin}/en/humite/getting-started`);
      await page.waitForSelector('[data-toc-popover-trigger]', { visible: true, timeout: 6000 });
      await page.click('[data-toc-popover-trigger]');
      await page.waitForSelector('[data-toc-popover-content] .copy-page', { visible: true, timeout: 6000 });
      await new Promise(r => setTimeout(r, 250));
      await page.click('[data-toc-popover-content] .copy-page');
      await page.waitForFunction(
        () => {
          const btn = document.querySelector('[data-toc-popover-content] .copy-page, .mobile-page-copy .copy-page');
          return btn && (btn.textContent?.includes('Copied') || btn.getAttribute('aria-label')?.includes('Copied'));
        },
        { timeout: 8000 },
      );
      const mobileClipboard = await page.evaluate(async () => {
        try {
          return await navigator.clipboard.readText();
        } catch {
          return null;
        }
      });
      assert(mobileClipboard !== null, 'Mobile CopyPage clipboard readText must succeed');
      assertIncludes(mobileClipboard, 'Humite', 'Copied EN markdown must contain expected English markdown content');
    },
  }),

  defineTest({
    id: 'T2-D3',
    tier: 2,
    feature: 'F4 Docs Layout & MDX',
    name: '4 wide reference routes (zh & en) use .doc-wide-reference with zero page horizontal overflow',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();

      for (const route of WIDE_REFERENCE_ROUTES) {
        for (const vp of [VIEWPORTS.desktop, VIEWPORTS.mobile]) {
          await page.setViewport(vp);
          await page.goto(`${origin}${route}`);
          const info = await page.evaluate(() => ({
            hasWideClass: Boolean(document.querySelector('.doc-wide-reference')),
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
          }));
          assert(info.hasWideClass, `${route} must apply .doc-wide-reference`);
          assertLessThanOrEqual(
            info.scrollWidth,
            info.innerWidth,
            `${route} horizontal overflow at ${vp.width}x${vp.height}`,
          );
        }
      }
    },
  }),

  defineTest({
    id: 'T2-D4',
    tier: 2,
    feature: 'F4 Docs Layout & MDX',
    name: 'Shiki code block copy button updates UI feedback and copies snippet on /humite/getting-started',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.grantClipboardPermissions(origin);
      await page.setViewport(VIEWPORTS.desktop);
      await page.goto(`${origin}/humite/getting-started`);

      // Shiki code copy button
      await page.evaluate(() => navigator.clipboard?.writeText?.('').catch(() => {}));
      const copyInit = await page.evaluate(() => {
        const article = document.querySelector('article, main') || document.body;
        const preBlocks = Array.from(article.querySelectorAll('pre'));
        const pre = preBlocks.find(
          p => p.textContent?.includes('bash docker/deploy.sh') && !p.textContent?.includes('```'),
        ) || preBlocks.find(p => p.textContent?.includes('bash docker/deploy.sh'));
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
        btn.setAttribute('data-e2e-copy-target', 't2-d4');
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
          beforeHtml,
          beforeLabel,
          beforeTitle,
          beforeText,
          beforeDataCopied,
          beforeDataChecked,
          beforeAriaPressed,
        };
      });
      assert(copyInit.found, 'Shiki code block copy button must exist');

      const copyVerified = await page.evaluate(async init => {
        const btn = document.querySelector('[data-e2e-copy-target="t2-d4"]');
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
        while (Date.now() < deadline) {
          uiChanged = hasUiFeedback();
          try {
            clipboardText = await navigator.clipboard.readText();
          } catch {
            clipboardText = null;
          }
          if (uiChanged && (clipboardText !== null && clipboardText.includes('bash docker/deploy.sh'))) {
            break;
          }
          await new Promise(r => setTimeout(r, 60));
        }
        if (btn) btn.removeAttribute('data-e2e-copy-target');
        return {
          uiChanged,
          clipboardMatched: clipboardText !== null && clipboardText.includes('bash docker/deploy.sh'),
        };
      }, copyInit);
      assert(
        copyVerified.uiChanged && copyVerified.clipboardMatched,
        `Shiki code block copy button must BOTH update UI feedback and copy snippet to clipboard (uiChanged=${copyVerified.uiChanged}, clipboardMatched=${copyVerified.clipboardMatched})`,
      );
    },
  }),

  defineTest({
    id: 'T2-D5',
    tier: 2,
    feature: 'F4 Docs Layout & MDX',
    name: 'prev/next pagination enforces first, middle, and last Humite doc boundaries',
    fn: async ({ getServerOrigin, getPage }) => {
      const origin = await getServerOrigin();
      const page = await getPage();
      await page.setViewport(VIEWPORTS.desktop);

      // First page (/humite/)
      await page.goto(`${origin}/humite/`);
      const first = await page.evaluate(() => {
        const nav = document.querySelector('#nd-page > div.\\@container, .prev-next, nav[aria-label*="前后"], nav[aria-label*="Previous"]');
        const links = Array.from(nav?.querySelectorAll('a') || []).map(a => a.getAttribute('href') || '');
        return { links };
      });
      assertEqual(first.links.length, 1, 'First Humite page should only have a next link');
      assertIncludes(first.links[0], '/humite/overview', 'First Humite page next must link to /humite/overview');

      // Middle page (/humite/getting-started)
      await page.goto(`${origin}/humite/getting-started`);
      const middle = await page.evaluate(() => {
        const nav = document.querySelector('#nd-page > div.\\@container, .prev-next, nav[aria-label*="前后"], nav[aria-label*="Previous"]');
        return Array.from(nav?.querySelectorAll('a') || []).map(a => a.getAttribute('href') || '');
      });
      assertEqual(middle.length, 2, 'Middle Humite page must have both prev and next links');
      assertIncludes(middle[0], '/humite/overview', 'getting-started prev -> overview');
      assertIncludes(middle[1], '/humite/user-guide', 'getting-started next -> user-guide');

      // Last page (/humite/screenshot-credits)
      await page.goto(`${origin}/humite/screenshot-credits`);
      const last = await page.evaluate(() => {
        const nav = document.querySelector('#nd-page > div.\\@container, .prev-next, nav[aria-label*="前后"], nav[aria-label*="Previous"]');
        return Array.from(nav?.querySelectorAll('a') || []).map(a => a.getAttribute('href') || '');
      });
      assertEqual(last.length, 1, 'Last Humite page should only have a prev link');
      assertIncludes(last[0], '/humite/clean-code-audit', 'screenshot-credits prev -> clean-code-audit');

      // English boundaries (/en/humite/, /en/humite/getting-started, /en/humite/screenshot-credits)
      await page.goto(`${origin}/en/humite/`);
      const enFirst = await page.evaluate(() => {
        const nav = document.querySelector('#nd-page > div.\\@container, .prev-next, nav[aria-label*="Previous"], nav[aria-label*="前后"]');
        return Array.from(nav?.querySelectorAll('a') || []).map(a => a.getAttribute('href') || '');
      });
      assertEqual(enFirst.length, 1, 'First EN Humite page should only have a next link');
      assertIncludes(enFirst[0], '/en/humite/overview', 'First EN Humite page next must link to /en/humite/overview');

      await page.goto(`${origin}/en/humite/getting-started`);
      const enMiddle = await page.evaluate(() => {
        const nav = document.querySelector('#nd-page > div.\\@container, .prev-next, nav[aria-label*="Previous"], nav[aria-label*="前后"]');
        return Array.from(nav?.querySelectorAll('a') || []).map(a => a.getAttribute('href') || '');
      });
      assertEqual(enMiddle.length, 2, 'Middle EN Humite page must have both prev and next links');
      assertIncludes(enMiddle[0], '/en/humite/overview', 'EN getting-started prev -> /en/humite/overview');
      assertIncludes(enMiddle[1], '/en/humite/user-guide', 'EN getting-started next -> /en/humite/user-guide');

      await page.goto(`${origin}/en/humite/screenshot-credits`);
      const enLast = await page.evaluate(() => {
        const nav = document.querySelector('#nd-page > div.\\@container, .prev-next, nav[aria-label*="Previous"], nav[aria-label*="前后"]');
        return Array.from(nav?.querySelectorAll('a') || []).map(a => a.getAttribute('href') || '');
      });
      assertEqual(enLast.length, 1, 'Last EN Humite page should only have a prev link');
      assertIncludes(enLast[0], '/en/humite/clean-code-audit', 'EN screenshot-credits prev -> /en/humite/clean-code-audit');
    },
  }),
];
