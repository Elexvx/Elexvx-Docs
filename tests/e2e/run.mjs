#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import {
  assert,
  assertEqual,
  assertIncludes,
  runTestSuite,
} from './lib/assertions.mjs';
import {
  findChromeExecutable,
  launchBrowser,
  registerCleanupHooks,
  resolvePuppeteerPackage,
} from './lib/browser.mjs';
import {
  ALL_ROUTES,
  RAW_MARKDOWN_PATHS,
  ROOT_DIR,
  SITEMAP_ROUTES,
  STATIC_ASSETS,
  VIEWPORTS,
} from './lib/constants.mjs';
import { startStaticServer } from './lib/static-server.mjs';
import { tier1Tests } from './tier1-structure.mjs';
import { tier2Tests } from './tier2-edges.mjs';
import { tier3Tests } from './tier3-combinations.mjs';
import { tier4Tests } from './tier4-scenarios.mjs';
import { tier5Tests } from './tier5-adversarial.mjs';

function parseArgs(argv) {
  const tiers = new Set();
  let all = false;
  let dryRun = false;
  let selfCheck = false;
  let driver = 'auto';
  let json = false;
  let reuseDev = false;
  let filter = '';
  let help = false;

  for (const arg of argv) {
    if (arg === '--all') all = true;
    else if (arg === '--dry-run') dryRun = true;
    else if (arg === '--self-check') selfCheck = true;
    else if (arg === '--json') json = true;
    else if (arg === '--reuse-dev') reuseDev = true;
    else if (arg === '--help' || arg === '-h') help = true;
    else if (arg.startsWith('--tier=')) {
      for (const part of arg.slice('--tier='.length).split(',')) {
        const n = Number.parseInt(part.trim(), 10);
        if (![1, 2, 3, 4, 5].includes(n)) {
          throw new Error(`Invalid tier value: ${part}`);
        }
        tiers.add(n);
      }
    } else if (arg.startsWith('--driver=')) {
      driver = arg.slice('--driver='.length).trim();
      if (!['auto', 'puppeteer', 'cdp'].includes(driver)) {
        throw new Error(`Invalid driver: ${driver}. Expected auto|puppeteer|cdp.`);
      }
    } else if (arg.startsWith('--filter=')) {
      filter = arg.slice('--filter='.length).trim().toLowerCase();
    } else {
      throw new Error(`Unknown CLI argument: ${arg}`);
    }
  }

  if (all || (tiers.size === 0 && !selfCheck)) {
    tiers.add(1);
    tiers.add(2);
    tiers.add(3);
    tiers.add(4);
    tiers.add(5);
  }

  return { tiers, all, dryRun, selfCheck, driver, json, reuseDev, filter, help };
}

function printHelp() {
  console.log(`Usage: node tests/e2e/run.mjs [options]

Options:
  --tier=1|2|3|4|5      Run specific tier(s) (comma-separated or repeated)
  --all                 Run all tiers 1-5 (default when no --tier/--self-check)
  --dry-run             Validate manifest, browser discovery, and list tests without running
  --self-check          Verify static-server + Chrome + driver harness on an in-memory fixture
  --driver=auto|puppeteer|cdp
  --filter=<text>       Filter tests by ID or name substring
  --reuse-dev           Allow T3-7 to probe an already-running 127.0.0.1:4173 dev server
  --json                Emit structured JSON output
  --help                Show help
`);
}

function validateManifestInvariants() {
  assertEqual(ALL_ROUTES.length, 48, 'Manifest ALL_ROUTES count');
  assertEqual(SITEMAP_ROUTES.length, 46, 'Manifest SITEMAP_ROUTES count');
  assertEqual(STATIC_ASSETS.length, 64, 'Manifest STATIC_ASSETS count');
  assertEqual(RAW_MARKDOWN_PATHS.length, 42, 'Manifest RAW_MARKDOWN_PATHS count');

  const allTests = [...tier1Tests, ...tier2Tests, ...tier3Tests, ...tier4Tests, ...tier5Tests];
  assertEqual(tier1Tests.length, 20, 'Tier 1 test count');
  assertEqual(tier2Tests.length, 20, 'Tier 2 test count');
  assertEqual(tier3Tests.length, 7, 'Tier 3 test count');
  assertEqual(tier4Tests.length, 7, 'Tier 4 test count');
  assertEqual(tier5Tests.length, 11, 'Tier 5 test count');
  assertEqual(allTests.length, 65, 'Total E2E test count');
}

async function runSelfCheck({ driver, json }) {
  validateManifestInvariants();
  const executablePath = findChromeExecutable();
  const puppeteerPkg = resolvePuppeteerPackage();

  const server = await startStaticServer({
    fixtures: {
      '/': {
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: `<!doctype html>
<html lang="zh-CN" data-theme="dark">
<head><meta charset="utf-8"><title>Self-Check</title></head>
<body>
  <h1 id="title">E2E Self-Check OK</h1>
  <button id="btn" type="button" onclick="this.dataset.clicked='yes'; console.error('expected-self-check-console-error');">Probe</button>
  <script>
    window.__probeReady = true;
  </script>
</body>
</html>`,
      },
      '/ping.json': {
        status: 200,
        contentType: 'application/json; charset=utf-8',
        body: JSON.stringify({ ok: true }),
      },
    },
  });

  const browser = await launchBrowser({ driver, viewport: VIEWPORTS.desktop });
  const startTime = Date.now();
  try {
    const page = await browser.newPage();
    const res = await page.goto(`${server.origin}/`);
    assertEqual(res.status, 200, 'Self-check fixture HTTP 200');

    const dom = await page.evaluate(() => ({
      h1: document.querySelector('#title')?.textContent?.trim(),
      ready: window.__probeReady === true,
    }));
    assertEqual(dom.h1, 'E2E Self-Check OK', 'Self-check H1 evaluation');
    assert(dom.ready, 'Self-check inline script execution');

    // Verify console error capture + click interaction
    await page.click('#btn');
    await page.waitForFunction(() => document.querySelector('#btn')?.dataset.clicked === 'yes', { timeout: 5000 });
    await new Promise(r => setTimeout(r, 80));
    assert(
      page.consoleErrors().some(msg => msg.includes('expected-self-check-console-error')),
      'Self-check must capture console.error diagnostics',
    );

    // Verify 404 network failure capture
    page.clearDiagnostics();
    await page.evaluate(() => fetch('/does-not-exist-self-check.json').catch(() => {}));
    await new Promise(r => setTimeout(r, 120));
    assert(
      page.failedRequests().some(req => req.status === 404 && req.url.includes('does-not-exist-self-check.json')),
      'Self-check must capture >=400 network response diagnostics',
    );

    // Verify JSON fixture endpoint
    const pingRes = await fetch(`${server.origin}/ping.json`);
    assertEqual(pingRes.status, 200, 'Self-check JSON fixture status');
    const pingJson = await pingRes.json();
    assertEqual(pingJson.ok, true, 'Self-check JSON body');

    const report = {
      mode: 'self-check',
      status: 'passed',
      driver: browser.driver,
      executablePath,
      puppeteerCached: puppeteerPkg ? `${puppeteerPkg.version}` : null,
      fixtureOrigin: server.origin,
      durationMs: Date.now() - startTime,
    };

    if (json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(`SELF-CHECK PASS (${report.durationMs}ms)`);
      console.log(`  Driver: ${report.driver}`);
      console.log(`  Chrome: ${report.executablePath}`);
      console.log(`  Fixture server: ${report.fixtureOrigin}`);
    }
    return 0;
  } finally {
    await browser.close().catch(() => {});
    await server.close().catch(() => {});
  }
}

async function main() {
  registerCleanupHooks();
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return 0;
  }

  validateManifestInvariants();

  if (opts.selfCheck) {
    return await runSelfCheck(opts);
  }

  const allTests = [...tier1Tests, ...tier2Tests, ...tier3Tests, ...tier4Tests, ...tier5Tests];
  const selected = allTests.filter(t => {
    if (!opts.tiers.has(t.tier)) return false;
    if (opts.filter) {
      return (
        t.id.toLowerCase().includes(opts.filter) ||
        t.name.toLowerCase().includes(opts.filter) ||
        t.feature.toLowerCase().includes(opts.filter)
      );
    }
    return true;
  });

  if (opts.dryRun) {
    const chrome = findChromeExecutable();
    const pup = resolvePuppeteerPackage();
    const summary = await runTestSuite(selected, {}, { dryRun: true, json: opts.json });
    const payload = {
      mode: 'dry-run',
      driverRequested: opts.driver,
      resolvedDriver: opts.driver === 'cdp' ? 'cdp' : pup ? `puppeteer-core@${pup.version}` : 'cdp',
      executablePath: chrome,
      manifest: {
        routes: ALL_ROUTES.length,
        sitemapRoutes: SITEMAP_ROUTES.length,
        staticAssets: STATIC_ASSETS.length,
        rawMarkdown: RAW_MARKDOWN_PATHS.length,
      },
      ...summary,
    };
    if (opts.json) {
      console.log(JSON.stringify(payload, null, 2));
    } else {
      console.log(
        `\nDRY-RUN COMPLETE: ${summary.total} tests listed (Tier1=${tier1Tests.length}, Tier2=${tier2Tests.length}, Tier3=${tier3Tests.length}, Tier4=${tier4Tests.length}, Tier5=${tier5Tests.length})`,
      );
      console.log(`  Chrome: ${chrome}`);
      console.log(`  Driver: ${payload.resolvedDriver}`);
    }
    return 0;
  }

  let server = null;
  let browser = null;
  let sharedPage = null;
  const isolatedPages = [];

  const getServerOrigin = async () => {
    if (!server) {
      const distDir = path.join(ROOT_DIR, 'dist');
      if (!fs.existsSync(distDir)) {
        throw new Error(`dist/ directory does not exist at ${distDir}. Run pnpm build first.`);
      }
      server = await startStaticServer({ rootDir: distDir });
    }
    return server.origin;
  };

  const ensureBrowser = async () => {
    if (!browser) {
      browser = await launchBrowser({ driver: opts.driver, viewport: VIEWPORTS.desktop });
    }
    return browser;
  };

  const getPage = async () => {
    const b = await ensureBrowser();
    if (sharedPage) {
      await sharedPage.close().catch(() => {});
      sharedPage = null;
    }
    sharedPage = await b.newPage();
    return sharedPage;
  };

  const newIsolatedPage = async () => {
    const b = await ensureBrowser();
    const p = await b.newPage();
    isolatedPages.push(p);
    return p;
  };

  const cleanup = async () => {
    for (const p of isolatedPages) {
      await p.close().catch(() => {});
    }
    if (sharedPage) {
      await sharedPage.close().catch(() => {});
    }
    if (browser) {
      await browser.close().catch(() => {});
    }
    if (server) {
      await server.close().catch(() => {});
    }
  };

  try {
    const summary = await runTestSuite(
      selected,
      {
        getServerOrigin,
        getPage,
        newIsolatedPage,
        options: opts,
      },
      { json: opts.json, dryRun: false },
    );

    if (opts.json) {
      console.log(JSON.stringify(summary, null, 2));
    } else {
      console.log(
        `\nSUMMARY: ${summary.passed}/${summary.total} passed, ${summary.failed} failed (${summary.durationMs}ms)`,
      );
    }
    return summary.failed > 0 ? 1 : 0;
  } finally {
    await cleanup();
  }
}

main()
  .then(code => {
    process.exit(code);
  })
  .catch(err => {
    console.error(err instanceof Error ? err.stack || err.message : String(err));
    process.exit(1);
  });
