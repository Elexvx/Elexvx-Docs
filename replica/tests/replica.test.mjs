import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const routes = JSON.parse(readFileSync(resolve(root, 'src/captured/routes.json'), 'utf8'));
const client = resolve(root, 'dist/client');

test('every captured route builds its own native document and complete local asset graph', () => {
  const modules = new Set();
  for (const [route, source] of Object.entries(routes)) {
    const html = readFileSync(resolve(client, route.slice(1), 'index.html'), 'utf8');
    const original = readFileSync(resolve(root, 'src/captured', source), 'utf8');
    assert.equal(html.match(/<title>(.*?)<\/title>/s)?.[1], original.match(/<title>(.*?)<\/title>/s)?.[1], route);
    assert.doesNotMatch(html, /\?dpl=dpl_/, 'deployment keys must not split the React module cache');
    assert.doesNotMatch(html, /<script[^>]+(?:DocsAgentLauncher\.|Analytics\.|WebMcp\.|chatkit\.js)/);
    for (const [, path] of html.matchAll(/(?:src|component-url|renderer-url)=["'](\/[^"']+)["']/g)) {
      const file = resolve(client, decodeURIComponent(path.split('?')[0].slice(1)));
      assert.ok(existsSync(file), `${route}: missing ${path}`);
      if (file.endsWith('.js')) modules.add(file);
    }
  }
  for (const file of modules) {
    const code = readFileSync(file, 'utf8');
    assert.doesNotMatch(code, /\?dpl=dpl_/);
    for (const [, path] of code.matchAll(/(?:from\s*|import\s*\()["'`](\.\.?\/[^"'`]+)["'`]/g)) {
      const dependency = resolve(dirname(file), path.split('?')[0]);
      assert.ok(existsSync(dependency), `${file}: missing ${path}`);
      if (dependency.endsWith('.js')) modules.add(dependency);
    }
  }
  assert.ok(modules.size > 50, 'native interactive component dependencies are included');
});

test('documentation copy actions have local Markdown rather than HTML fallback', () => {
  for (const route of Object.keys(routes).filter(p => p.startsWith('/api/'))) {
    const markdown = readFileSync(resolve(client, route.slice(1) + '.md'), 'utf8');
    assert.ok(/^# /m.test(markdown), `${route} contains a Markdown heading, with optional source frontmatter`);
    assert.doesNotMatch(markdown, /<!doctype html>/i, route);
    const html = readFileSync(resolve(client, route.slice(1), 'index.html'), 'utf8');
    const template = html.match(/data-page-copy-url-template="([^"]+)"[^>]*data-content-switcher-value="([^"]+)"/);
    if (template) {
      const selected = readFileSync(resolve(client, template[1].replace(':value', template[2]).slice(1)), 'utf8');
      assert.ok(/^# /m.test(selected), `${route}: selected-model Markdown is available locally`);
    }
  }
});
