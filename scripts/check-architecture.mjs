#!/usr/bin/env node
/**
 * Automated Architectural Fitness Functions (Clean Architecture ADP / SDP / Dependency Rule):
 * 1. [CA-ADP] Zero cyclic dependencies across all src/ modules (strict DAG).
 * 2. [DR-04 / CA-SDP] src/lib/* must not import from src/components/* or src/app/*.
 * 3. [DR-04 / CA-SDP] src/components/ui/* primitives must only depend on external packages,
 *    sibling ui/* primitives, or @/lib/utils — never upward on feature components, providers, or app/.
 * 4. [DR-04] src/components/* must not import from src/app/*.
 * 5. [AP-04] scripts/* must not use bare `.pipe(res)` without stream/promises `pipeline`.
 */
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const srcDir = path.join(rootDir, 'src');
const scriptsDir = path.join(rootDir, 'scripts');

const SOURCE_EXTENSIONS = ['.ts', '.tsx', '.mts', '.mjs', '.js', '.jsx'];

function collectSourceFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(full));
    } else if (
      entry.isFile() &&
      SOURCE_EXTENSIONS.some(ext => entry.name.endsWith(ext)) &&
      !entry.name.endsWith('.d.ts') &&
      !entry.name.endsWith('.d.mts')
    ) {
      results.push(full);
    }
  }
  return results;
}

function parseImportSpecifiers(code) {
  const specifiers = [];
  const staticImportRe = /\b(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g;
  const dynamicImportRe = /\bimport\(\s*['"]([^'"]+)['"]\s*\)/g;
  for (const match of code.matchAll(staticImportRe)) {
    specifiers.push(match[1]);
  }
  for (const match of code.matchAll(dynamicImportRe)) {
    specifiers.push(match[1]);
  }
  return specifiers;
}

function resolveInternalModule(fromFile, specifier) {
  let candidateBase = null;
  if (specifier.startsWith('@/')) {
    candidateBase = path.join(srcDir, specifier.slice(2));
  } else if (specifier.startsWith('.')) {
    candidateBase = path.resolve(path.dirname(fromFile), specifier);
  } else {
    return null;
  }

  if (fs.existsSync(candidateBase) && fs.statSync(candidateBase).isFile()) {
    return candidateBase;
  }
  for (const ext of SOURCE_EXTENSIONS) {
    const withExt = candidateBase + ext;
    if (fs.existsSync(withExt) && fs.statSync(withExt).isFile()) {
      return withExt;
    }
  }
  for (const ext of SOURCE_EXTENSIONS) {
    const asIndex = path.join(candidateBase, 'index' + ext);
    if (fs.existsSync(asIndex) && fs.statSync(asIndex).isFile()) {
      return asIndex;
    }
  }
  return null;
}

function classifyLayer(relFromSrc) {
  if (relFromSrc.startsWith('lib/')) return 'lib';
  if (relFromSrc.startsWith('components/ui/')) return 'ui';
  if (relFromSrc.startsWith('components/')) return 'components';
  if (relFromSrc.startsWith('app/')) return 'app';
  if (relFromSrc.startsWith('styles/')) return 'styles';
  return 'other';
}

const files = collectSourceFiles(srcDir);
const graph = new Map();
const violations = [];

for (const file of files) {
  const relFile = path.relative(srcDir, file).replaceAll(path.sep, '/');
  const fromLayer = classifyLayer(relFile);
  const code = fs.readFileSync(file, 'utf8');
  const deps = new Set();

  for (const spec of parseImportSpecifiers(code)) {
    const resolved = resolveInternalModule(file, spec);
    if (!resolved || !resolved.startsWith(srcDir + path.sep)) continue;
    const relTarget = path.relative(srcDir, resolved).replaceAll(path.sep, '/');
    const toLayer = classifyLayer(relTarget);
    deps.add(relTarget);

    if (fromLayer === 'lib' && (toLayer === 'components' || toLayer === 'ui' || toLayer === 'app')) {
      violations.push(`[DR-04] Foundation layer "src/${relFile}" must not depend upward on "src/${relTarget}"`);
    }
    if (fromLayer === 'ui' && toLayer !== 'ui' && relTarget !== 'lib/utils.ts') {
      violations.push(`[DR-04/CA-SDP] UI primitive "src/${relFile}" must remain domain-agnostic (illegal import "src/${relTarget}")`);
    }
    if ((fromLayer === 'components' || fromLayer === 'ui') && toLayer === 'app') {
      violations.push(`[DR-04] Component "src/${relFile}" must not depend upward on route layer "src/${relTarget}"`);
    }
  }

  graph.set(relFile, [...deps]);
}

// Detect cycles via Tarjan/DFS 3-color traversal ([CA-ADP])
const WHITE = 0;
const GRAY = 1;
const BLACK = 2;
const color = new Map([...graph.keys()].map(k => [k, WHITE]));
const stack = [];

function dfs(node) {
  color.set(node, GRAY);
  stack.push(node);
  for (const next of graph.get(node) ?? []) {
    if (!color.has(next)) continue;
    const state = color.get(next);
    if (state === GRAY) {
      const cycleStart = stack.indexOf(next);
      const cycle = [...stack.slice(cycleStart), next].map(n => `src/${n}`).join(' -> ');
      violations.push(`[CA-ADP] Cyclic dependency detected: ${cycle}`);
    } else if (state === WHITE) {
      dfs(next);
    }
  }
  stack.pop();
  color.set(node, BLACK);
}

for (const node of graph.keys()) {
  if (color.get(node) === WHITE) {
    dfs(node);
  }
}

// Guard scripts against bare .pipe(res) stream leaks ([AP-04])
for (const scriptFile of collectSourceFiles(scriptsDir)) {
  const relScript = path.relative(rootDir, scriptFile).replaceAll(path.sep, '/');
  if (relScript === 'scripts/check-architecture.mjs') continue;
  const content = fs.readFileSync(scriptFile, 'utf8');
  if (/\.pipe\(\s*res\s*\)/.test(content)) {
    violations.push(`[AP-04] "${relScript}" uses bare .pipe(res); use stream/promises pipeline() instead.`);
  }
}

if (violations.length > 0) {
  console.error('Architectural fitness check FAILED:\n' + violations.map(v => `  - ${v}`).join('\n'));
  process.exit(1);
}

console.log(
  `Architectural fitness check PASSED: ${files.length} src modules verified (0 cycles, strict lib -> ui -> components -> app layering, safe stream pipelines).`,
);
