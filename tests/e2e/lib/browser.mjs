import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT_DIR, VIEWPORTS } from './constants.mjs';
import { launchCdpBrowser } from './cdp.mjs';
import { stopAllDevServers } from './dev-server.mjs';
import { stopAllStaticServers } from './static-server.mjs';

const activeBrowsers = new Set();
let hooksRegistered = false;
let signalShutdownPromise = null;

export async function closeAllBrowsers() {
  await Promise.allSettled([...activeBrowsers].map(handle => handle.close()));
}

export async function cleanupAllResources() {
  await Promise.allSettled([
    stopAllDevServers(),
    stopAllStaticServers(),
    closeAllBrowsers(),
  ]);
}

export function registerCleanupHooks() {
  if (hooksRegistered) return;
  hooksRegistered = true;
  const handleSignal = exitCode => {
    if (!signalShutdownPromise) {
      signalShutdownPromise = cleanupAllResources().finally(() => {
        process.exit(exitCode);
      });
    }
  };
  process.on('SIGINT', () => handleSignal(130));
  process.on('SIGTERM', () => handleSignal(143));
}

function candidateHomes() {
  return [...new Set([os.homedir(), path.resolve(ROOT_DIR, '..', '..', '..')])];
}

function safeReadDir(dir) {
  try {
    return fs.existsSync(dir) ? fs.readdirSync(dir) : [];
  } catch {
    return [];
  }
}

export function findChromeExecutable() {
  const candidates = [];
  if (process.env.CHROME_PATH) {
    candidates.push(process.env.CHROME_PATH);
  }

  for (const home of candidateHomes()) {
    const pupHeadless = path.join(home, '.cache', 'puppeteer', 'chrome-headless-shell');
    for (const ver of safeReadDir(pupHeadless).sort().reverse()) {
      for (const arch of ['chrome-headless-shell-mac-arm64', 'chrome-headless-shell-mac-x64', 'chrome-headless-shell-linux64']) {
        candidates.push(path.join(pupHeadless, ver, arch, 'chrome-headless-shell'));
      }
    }

    const pupChrome = path.join(home, '.cache', 'puppeteer', 'chrome');
    for (const ver of safeReadDir(pupChrome).sort().reverse()) {
      for (const arch of ['chrome-mac-arm64', 'chrome-mac-x64']) {
        candidates.push(
          path.join(pupChrome, ver, arch, 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
        );
      }
      candidates.push(path.join(pupChrome, ver, 'chrome-linux64', 'chrome'));
    }

    const pwCache = path.join(home, 'Library', 'Caches', 'ms-playwright');
    for (const entry of safeReadDir(pwCache).sort().reverse()) {
      if (entry.startsWith('chromium-')) {
        for (const arch of ['chrome-mac-arm64', 'chrome-mac']) {
          candidates.push(
            path.join(pwCache, entry, arch, 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
          );
        }
      }
      if (entry.startsWith('chromium_headless_shell-')) {
        for (const arch of ['chrome-headless-shell-mac-arm64', 'chrome-headless-shell-mac-x64']) {
          candidates.push(path.join(pwCache, entry, arch, 'chrome-headless-shell'));
        }
      }
    }
  }

  candidates.push(
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  );

  for (const candidate of candidates) {
    try {
      if (candidate && fs.existsSync(candidate)) {
        return candidate;
      }
    } catch {
      // skip inaccessible candidate paths
    }
  }

  throw new Error('No local Chrome/Chromium binary found. Checked CHROME_PATH, puppeteer cache, ms-playwright cache, and /Applications.');
}

export function resolvePuppeteerPackage() {
  const candidateDirs = [
    path.join(ROOT_DIR, 'node_modules', 'puppeteer-core'),
  ];

  for (const home of candidateHomes()) {
    const npxRoot = path.join(home, '.npm', '_npx');
    for (const entry of safeReadDir(npxRoot)) {
      candidateDirs.push(path.join(npxRoot, entry, 'node_modules', 'puppeteer-core'));
    }
  }

  const found = [];
  for (const dir of candidateDirs) {
    const pkgPath = path.join(dir, 'package.json');
    if (!fs.existsSync(pkgPath)) continue;
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      const relEntry =
        pkg.exports?.['.']?.import ||
        pkg.exports?.['.']?.default ||
        pkg.main ||
        './lib/puppeteer/puppeteer-core.js';
      const entryPath = path.resolve(dir, relEntry);
      if (fs.existsSync(entryPath)) {
        found.push({ dir, version: pkg.version || '0.0.0', entryPath });
      }
    } catch {
      // skip invalid package
    }
  }

  found.sort((a, b) => b.version.localeCompare(a.version, undefined, { numeric: true }));
  return found[0] || null;
}

function createTempProfileDir() {
  const base = fs.existsSync(path.join(ROOT_DIR, 'node_modules'))
    ? path.join(ROOT_DIR, 'node_modules', '.cache', 'e2e-chrome')
    : path.join(ROOT_DIR, '.e2e-chrome-tmp');
  fs.mkdirSync(base, { recursive: true });
  return fs.mkdtempSync(path.join(base, 'profile-'));
}

function wrapPuppeteerPage(pupPage) {
  const _consoleErrors = [];
  const _pageErrors = [];
  const _failedRequests = [];

  pupPage.on('console', msg => {
    if (msg.type() === 'error') {
      _consoleErrors.push(msg.text());
    }
  });
  pupPage.on('pageerror', err => {
    _pageErrors.push(err instanceof Error ? err.message : String(err));
  });
  pupPage.on('response', res => {
    if (res.status() >= 400) {
      _failedRequests.push({
        url: res.url(),
        status: res.status(),
        method: res.request().method(),
        resourceType: res.request().resourceType(),
      });
    }
  });
  pupPage.on('requestfailed', req => {
    const errText = req.failure()?.errorText || 'net::ERR_FAILED';
    if (errText === 'net::ERR_ABORTED') return;
    _failedRequests.push({
      url: req.url(),
      status: 0,
      method: req.method(),
      resourceType: req.resourceType(),
      errorText: errText,
    });
  });

  let clipboardCdp = null;
  const resolveKeyName = (key, modifiers = []) => {
    if (key === ' ') return 'Space';
    return key;
  };

  return {
    consoleErrors: () => [..._consoleErrors],
    pageErrors: () => [..._pageErrors],
    failedRequests: () => [..._failedRequests],
    clearDiagnostics: () => {
      _consoleErrors.length = 0;
      _pageErrors.length = 0;
      _failedRequests.length = 0;
    },
    evaluate: (fn, ...args) => pupPage.evaluate(fn, ...args),
    evaluateOnNewDocument: (fn, ...args) => pupPage.evaluateOnNewDocument(fn, ...args),
    setViewport: ({ width, height, deviceScaleFactor = 1, mobile = width <= 500 }) =>
      pupPage.setViewport({ width, height, deviceScaleFactor, isMobile: mobile }),
    emulateMedia: async ({ reducedMotion = null } = {}) => {
      const features = [];
      if (reducedMotion !== null && reducedMotion !== undefined) {
        features.push({ name: 'prefers-reduced-motion', value: reducedMotion });
      }
      await pupPage.emulateMediaFeatures(features);
    },
    goto: async (url, { timeout = 25000 } = {}) => {
      const res = await pupPage.goto(url, { waitUntil: 'load', timeout });
      await new Promise(r => setTimeout(r, 80));
      return {
        status: res ? res.status() : 200,
        url: pupPage.url(),
      };
    },
    reload: async ({ timeout = 25000 } = {}) => {
      const res = await pupPage.reload({ waitUntil: 'load', timeout });
      await new Promise(r => setTimeout(r, 80));
      return {
        status: res ? res.status() : 200,
        url: pupPage.url(),
      };
    },
    url: async () => pupPage.url(),
    waitForSelector: (selector, { timeout = 15000, visible = false } = {}) =>
      pupPage.waitForSelector(selector, { timeout, visible }),
    waitForFunction: (fn, { timeout = 15000, polling = 60 } = {}, ...args) =>
      pupPage.waitForFunction(fn, { timeout, polling }, ...args),
    pointerMove: (x, y) => pupPage.mouse.move(x, y),
    hover: async selector => {
      await pupPage.waitForSelector(selector, { timeout: 15000, visible: true });
      const rect = await pupPage.evaluate(sel => {
        const el = document.querySelector(sel);
        if (!el) return null;
        el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, width: r.width, height: r.height };
      }, selector);
      if (!rect || rect.width <= 0 || rect.height <= 0) {
        throw new Error(`Element disappeared or has zero bounding box before hover: ${selector}`);
      }
      await pupPage.mouse.move(rect.x, rect.y);
      return rect;
    },
    clickAt: (x, y, { clickCount = 1 } = {}) => pupPage.mouse.click(x, y, { clickCount }),
    click: async selector => {
      await pupPage.waitForSelector(selector, { timeout: 15000, visible: true });
      const rect = await pupPage.evaluate(sel => {
        const el = document.querySelector(sel);
        if (!el) return null;
        el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, width: r.width, height: r.height };
      }, selector);
      if (!rect || rect.width <= 0 || rect.height <= 0) {
        throw new Error(`Element disappeared or has zero bounding box before click: ${selector}`);
      }
      await pupPage.mouse.click(rect.x, rect.y);
      return rect;
    },
    focus: async selector => {
      await pupPage.waitForSelector(selector, { timeout: 15000 });
      await pupPage.focus(selector);
    },
    type: async (selector, text) => {
      await pupPage.waitForSelector(selector, { timeout: 15000, visible: true });
      await pupPage.focus(selector);
      await pupPage.keyboard.type(String(text));
    },
    clearAndType: async (selector, text) => {
      await pupPage.waitForSelector(selector, { timeout: 15000, visible: true });
      await pupPage.click(selector);
      await pupPage.evaluate(sel => {
        const el = document.querySelector(sel);
        if (el && 'value' in el) {
          const proto = Object.getPrototypeOf(el);
          const desc = Object.getOwnPropertyDescriptor(proto, 'value');
          if (desc?.set) desc.set.call(el, '');
          else el.value = '';
          el.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }, selector);
      if (text) {
        await pupPage.keyboard.type(String(text));
      }
    },
    pressKey: async (key, { modifiers = [] } = {}) => {
      for (const mod of modifiers) {
        await pupPage.keyboard.down(mod);
      }
      await pupPage.keyboard.press(resolveKeyName(key, modifiers));
      for (const mod of [...modifiers].reverse()) {
        await pupPage.keyboard.up(mod);
      }
    },
    grantClipboardPermissions: async origin => {
      try {
        clipboardCdp ||= await pupPage.createCDPSession();
        const ctxId = pupPage.browserContext()?.id;
        const ctxParam = ctxId ? { browserContextId: ctxId } : {};
        await clipboardCdp.send('Browser.setPermission', {
          permission: { name: 'clipboard-write' },
          setting: 'granted',
          origin,
          ...ctxParam,
        });
        await clipboardCdp.send('Browser.setPermission', {
          permission: { name: 'clipboard-read' },
          setting: 'granted',
          origin,
          ...ctxParam,
        });
      } catch {
        try {
          await pupPage.browserContext().overridePermissions(origin, [
            'clipboard-read',
            'clipboard-write',
          ]);
        } catch {
          // ignore if unsupported
        }
      }
    },
    close: async () => {
      if (clipboardCdp) {
        await clipboardCdp.detach().catch(() => {});
        clipboardCdp = null;
      }
      await pupPage.close();
    },
  };
}

async function launchPuppeteerBrowser({ executablePath, userDataDir, viewport }) {
  const pkgInfo = resolvePuppeteerPackage();
  if (!pkgInfo) {
    throw new Error('puppeteer-core not found in node_modules or ~/.npm/_npx');
  }
  const mod = await import(pathToFileURL(pkgInfo.entryPath).href);
  const puppeteer = mod.default || mod;
  fs.mkdirSync(userDataDir, { recursive: true });

  const browser = await puppeteer.launch({
    executablePath,
    headless: true,
    userDataDir,
    defaultViewport: { width: viewport.width, height: viewport.height, deviceScaleFactor: 1 },
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--lang=zh-CN'],
  });

  const child = browser.process?.();
  const exitPromise = child
    ? new Promise(resolve => {
        if (child.exitCode !== null || child.killed) resolve();
        else child.once('exit', resolve);
      })
    : Promise.resolve();

  let closePromise = null;
  return {
    driver: `puppeteer-core@${pkgInfo.version}`,
    executablePath,
    newPage: async () => {
      const context =
        typeof browser.createBrowserContext === 'function'
          ? await browser.createBrowserContext()
          : await browser.createIncognitoBrowserContext();
      const p = await context.newPage();
      await p.setViewport({ width: viewport.width, height: viewport.height, deviceScaleFactor: 1 });
      const wrapped = wrapPuppeteerPage(p);
      const origClose = wrapped.close;
      wrapped.close = async () => {
        await origClose().catch(() => {});
        await context.close().catch(() => {});
      };
      return wrapped;
    },
    close: () => {
      if (closePromise) return closePromise;
      closePromise = (async () => {
        try {
          await Promise.race([browser.close(), new Promise(r => setTimeout(r, 3000))]);
        } catch {
          // ignore
        }
        if (child && child.exitCode === null) {
          try {
            child.kill('SIGKILL');
          } catch {
            // ignore
          }
        }
        await Promise.race([exitPromise, new Promise(r => setTimeout(r, 1500))]);
        try {
          fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
        } catch {
          // ignore residual cleanup errors
        }
      })();
      return closePromise;
    },
  };
}

export async function launchBrowser({
  driver = 'auto',
  viewport = VIEWPORTS.desktop,
} = {}) {
  registerCleanupHooks();
  const executablePath = findChromeExecutable();
  const userDataDir = createTempProfileDir();

  let handle;
  if (driver === 'cdp') {
    handle = await launchCdpBrowser({ executablePath, userDataDir, viewport });
  } else if (driver === 'puppeteer') {
    handle = await launchPuppeteerBrowser({ executablePath, userDataDir, viewport });
  } else {
    const pkgInfo = resolvePuppeteerPackage();
    if (pkgInfo) {
      try {
        handle = await launchPuppeteerBrowser({ executablePath, userDataDir, viewport });
      } catch {
        handle = await launchCdpBrowser({ executablePath, userDataDir, viewport });
      }
    } else {
      handle = await launchCdpBrowser({ executablePath, userDataDir, viewport });
    }
  }

  const origClose = handle.close;
  handle.close = async () => {
    activeBrowsers.delete(handle);
    await origClose();
  };
  activeBrowsers.add(handle);
  return handle;
}
