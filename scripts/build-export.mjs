import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { supportedLocales } from '../src/lib/site-contract.mjs';

const cwd = process.cwd();
const outDir = path.join(cwd, 'out');
const distDir = path.join(cwd, 'dist');
const LEGACY_INDEX_FILES = ['llms.txt', 'llms-full.txt', 'llms.en.txt', 'llms-full.en.txt'];

function collectExpectedMarkdownPaths(locale) {
  const expected = [];
  const dir = path.join(cwd, 'content', 'humite', locale);
  if (!fs.existsSync(dir)) return expected;
  for (const name of fs.readdirSync(dir)) {
    if (!/\.mdx?$/.test(name)) continue;
    const mdName = name.replace(/\.mdx?$/, '.md');
    expected.push(path.join('humite', mdName));
  }
  return expected.sort();
}

// 1. Compile Fumadocs MDX (.source/)
execFileSync(process.execPath, [path.join(cwd, 'node_modules/fumadocs-mdx/dist/bin.js')], {
  stdio: 'inherit',
});

// 2. Clean out/ and run next build (output: 'export')
fs.rmSync(outDir, { recursive: true, force: true });
const nextArgs = [path.join(cwd, 'node_modules/next/dist/bin/next'), 'build'];
if (process.argv.includes('--webpack')) {
  nextArgs.push('--webpack');
}
execFileSync(process.execPath, nextArgs, {
  stdio: 'inherit',
});

if (!fs.existsSync(outDir)) {
  throw new Error('Expected Next.js static export directory out/ was not created.');
}

// 3. Replace dist/ with out/
fs.rmSync(distDir, { recursive: true, force: true });
try {
  fs.renameSync(outDir, distDir);
} catch {
  fs.cpSync(outDir, distDir, { recursive: true });
  fs.rmSync(outDir, { recursive: true, force: true });
}

for (const legacyFile of LEGACY_INDEX_FILES) {
  fs.rmSync(path.join(distDir, legacyFile), { force: true });
}

// 4. Verify Fumadocs Route Handlers emitted all raw markdown files & static search indices
for (const locale of supportedLocales) {
  for (const relMdPath of collectExpectedMarkdownPaths(locale)) {
    const mdPath = path.join(distDir, 'markdown', locale, relMdPath);
    if (!fs.existsSync(mdPath) || !fs.statSync(mdPath).isFile()) {
      throw new Error(`Expected Next static export to emit flat markdown file at ${mdPath}.`);
    }
  }
}

for (const filename of [
  'search-index.json',
  'search-index.en.json',
  'sitemap.xml',
  'robots.txt',
]) {
  const filePath = path.join(distDir, filename);
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    throw new Error(`Expected Next static export to emit flat file at ${filePath}.`);
  }
}

const zhPages = JSON.parse(fs.readFileSync(path.join(distDir, 'search-index.json'), 'utf8'));
const enPages = JSON.parse(fs.readFileSync(path.join(distDir, 'search-index.en.json'), 'utf8'));

console.log(
  `Exported static site to dist/: ${zhPages.length} zh + ${enPages.length} en markdown/search records, sitemap.xml, robots.txt.`,
);
