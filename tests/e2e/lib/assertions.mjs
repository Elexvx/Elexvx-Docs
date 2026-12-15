export class AssertionError extends Error {
  constructor(message, details = undefined) {
    super(message);
    this.name = 'AssertionError';
    this.details = details;
  }
}

export function fail(message, details = undefined) {
  throw new AssertionError(message, details);
}

export function assert(condition, message = 'Expected condition to be truthy', details = undefined) {
  if (!condition) {
    throw new AssertionError(message, details);
  }
}

export function assertEqual(actual, expected, message = undefined) {
  if (!Object.is(actual, expected)) {
    const prefix = message ? `${message}: ` : '';
    throw new AssertionError(
      `${prefix}expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
      { actual, expected },
    );
  }
}

export function assertNotEqual(actual, unexpected, message = undefined) {
  if (Object.is(actual, unexpected)) {
    const prefix = message ? `${message}: ` : '';
    throw new AssertionError(
      `${prefix}expected value not to equal ${JSON.stringify(unexpected)}`,
      { actual, unexpected },
    );
  }
}

export function assertIncludes(haystack, needle, message = undefined) {
  const ok = Array.isArray(haystack)
    ? haystack.includes(needle)
    : String(haystack ?? '').includes(String(needle));
  if (!ok) {
    const prefix = message ? `${message}: ` : '';
    throw new AssertionError(
      `${prefix}expected ${JSON.stringify(needle)} to be included`,
      { needle, sample: typeof haystack === 'string' ? haystack.slice(0, 300) : haystack },
    );
  }
}

export function assertNotIncludes(haystack, needle, message = undefined) {
  const found = Array.isArray(haystack)
    ? haystack.includes(needle)
    : String(haystack ?? '').includes(String(needle));
  if (found) {
    const prefix = message ? `${message}: ` : '';
    throw new AssertionError(
      `${prefix}expected ${JSON.stringify(needle)} NOT to be present`,
      { needle },
    );
  }
}

export function assertMatch(value, regex, message = undefined) {
  const str = String(value ?? '');
  if (!regex.test(str)) {
    const prefix = message ? `${message}: ` : '';
    throw new AssertionError(
      `${prefix}expected ${JSON.stringify(str.slice(0, 200))} to match ${regex}`,
      { regex: String(regex), sample: str.slice(0, 200) },
    );
  }
}

export function assertGreaterThan(actual, threshold, message = undefined) {
  if (!(typeof actual === 'number' && actual > threshold)) {
    const prefix = message ? `${message}: ` : '';
    throw new AssertionError(`${prefix}expected ${actual} > ${threshold}`, { actual, threshold });
  }
}

export function assertLessThanOrEqual(actual, threshold, message = undefined) {
  if (!(typeof actual === 'number' && actual <= threshold)) {
    const prefix = message ? `${message}: ` : '';
    throw new AssertionError(`${prefix}expected ${actual} <= ${threshold}`, { actual, threshold });
  }
}

export function defineTest({ id, tier, feature, name, timeoutMs = 45000, fn }) {
  if (!id || !tier || !feature || !name || typeof fn !== 'function') {
    throw new Error(`Invalid test definition: ${JSON.stringify({ id, tier, feature, name })}`);
  }
  return Object.freeze({ id, tier, feature, name, timeoutMs, fn });
}

function withTimeout(promise, ms, label) {
  let timer = null;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Timed out after ${ms}ms (${label})`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

export async function runTestSuite(tests, context, options = {}) {
  const { json = false, dryRun = false } = options;
  const results = [];
  const startedAt = Date.now();

  for (const test of tests) {
    const t0 = Date.now();
    if (dryRun) {
      results.push({
        id: test.id,
        tier: test.tier,
        feature: test.feature,
        name: test.name,
        status: 'dry-run',
        durationMs: 0,
      });
      if (!json) {
        console.log(`[DRY-RUN] [Tier ${test.tier}] ${test.id} (${test.feature}): ${test.name}`);
      }
      continue;
    }

    try {
      await withTimeout(Promise.resolve(test.fn(context)), test.timeoutMs, `${test.id} ${test.name}`);
      const durationMs = Date.now() - t0;
      results.push({
        id: test.id,
        tier: test.tier,
        feature: test.feature,
        name: test.name,
        status: 'passed',
        durationMs,
      });
      if (!json) {
        console.log(`PASS [T${test.tier}] ${test.id} - ${test.name} (${durationMs}ms)`);
      }
    } catch (err) {
      const durationMs = Date.now() - t0;
      const errorMessage = err instanceof Error ? err.message : String(err);
      const stack = err instanceof Error ? err.stack : undefined;
      results.push({
        id: test.id,
        tier: test.tier,
        feature: test.feature,
        name: test.name,
        status: 'failed',
        durationMs,
        error: errorMessage,
        details: err?.details,
        stack,
      });
      if (!json) {
        console.error(`FAIL [T${test.tier}] ${test.id} - ${test.name} (${durationMs}ms)`);
        console.error(`  -> ${errorMessage}`);
      }
    }
  }

  const totalDurationMs = Date.now() - startedAt;
  const passed = results.filter(r => r.status === 'passed').length;
  const failed = results.filter(r => r.status === 'failed').length;
  const dryRunCount = results.filter(r => r.status === 'dry-run').length;

  const byTier = {};
  for (const r of results) {
    const key = `tier${r.tier}`;
    if (!byTier[key]) byTier[key] = { total: 0, passed: 0, failed: 0, dryRun: 0 };
    byTier[key].total += 1;
    if (r.status === 'passed') byTier[key].passed += 1;
    else if (r.status === 'failed') byTier[key].failed += 1;
    else byTier[key].dryRun += 1;
  }

  const summary = {
    total: results.length,
    passed,
    failed,
    dryRun: dryRunCount,
    durationMs: totalDurationMs,
    byTier,
    results,
  };

  return summary;
}

const THEME_OPTION_INDEX = Object.freeze({ auto: 0, light: 1, dark: 2 });

/** Open a theme popover and select an explicit mode ('auto' | 'light' | 'dark'). */
export async function selectThemeMode(
  page,
  mode,
  triggerSelector = '.header-theme-toggle',
) {
  const optionIdx = THEME_OPTION_INDEX[mode];
  if (optionIdx === undefined) {
    throw new Error(`Unsupported theme mode: ${mode}`);
  }
  await page.click(triggerSelector);
  await page.waitForSelector('.theme-menu button', { visible: true, timeout: 5000 });
  await page.evaluate(idx => {
    const buttons = document.querySelectorAll('.theme-menu button');
    buttons[idx]?.click();
  }, optionIdx);
}
