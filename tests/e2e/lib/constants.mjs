import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const E2E_DIR = path.resolve(__dirname, '..');
export const ROOT_DIR = path.resolve(E2E_DIR, '../..');

export const SITE_ORIGIN = 'https://project-atlas.elexvx-johntao.chatgpt.site';
export const DEV_HOST = '127.0.0.1';
export const DEV_PORT = 4173;
export const FORBIDDEN_REPLICA_PORT = 4175;

export const LOCAL_STORAGE_KEYS = Object.freeze({
  theme: 'elexvx-docs-theme',
  language: 'elexvx-docs-language',
});

export const VIEWPORTS = Object.freeze({
  wide: { width: 1920, height: 1080 },
  desktop: { width: 1280, height: 720 },
  tablet: { width: 1100, height: 900 },
  mobile: { width: 390, height: 844 },
  narrow: { width: 320, height: 568 },
});

export const HUMITE_SLUGS = Object.freeze([
  'index',
  'overview',
  'getting-started',
  'user-guide',
  'catalog-and-upload',
  'reader-and-notes',
  'discovery-and-ming-library',
  'articles-and-vault',
  'administration',
  'deployment',
  'operations',
  'troubleshooting',
  'architecture',
  'data-and-routes',
  'configuration',
  'upgrading',
  'development',
  'api',
  'api-endpoints',
  'permissions',
  'qa-checklist',
]);

export const HUMITE_DOC_GROUPS = Object.freeze([
  {
    zh: '用户文档 · 安装与入门',
    en: 'User Guide · Setup & Basics',
    slugs: ['index', 'overview', 'getting-started', 'user-guide'],
  },
  {
    zh: '用户文档 · 日常功能指南',
    en: 'User Guide · Features',
    slugs: ['catalog-and-upload', 'reader-and-notes', 'discovery-and-ming-library', 'articles-and-vault'],
  },
  {
    zh: '用户文档 · 管理与日常维护',
    en: 'User Guide · Admin & Maintenance',
    slugs: ['administration', 'deployment', 'operations', 'troubleshooting'],
  },
  {
    zh: '研发文档 · 架构与工程规范',
    en: 'Engineering · Architecture & Specs',
    slugs: ['architecture', 'data-and-routes', 'configuration', 'upgrading', 'development'],
  },
  {
    zh: '研发文档 · 接口、权限与验证',
    en: 'Engineering · API, RBAC & QA',
    slugs: ['api', 'api-endpoints', 'permissions', 'qa-checklist'],
  },
]);

export const WIDE_REFERENCE_SLUGS = Object.freeze([
  'api-endpoints',
  'permissions',
  'data-and-routes',
  'qa-checklist',
]);

export const WIDE_REFERENCE_ROUTES = Object.freeze([
  ...WIDE_REFERENCE_SLUGS.map(slug => `/humite/${slug}`),
  ...WIDE_REFERENCE_SLUGS.map(slug => `/en/humite/${slug}`),
]);

const HUMITE_ZH_ROUTES = HUMITE_SLUGS.map(slug => (slug === 'index' ? '/humite/' : `/humite/${slug}`));
const HUMITE_EN_ROUTES = HUMITE_SLUGS.map(slug => (slug === 'index' ? '/en/humite/' : `/en/humite/${slug}`));

export const ZH_DOC_ROUTES = Object.freeze([
  ...HUMITE_ZH_ROUTES,
]);

export const EN_DOC_ROUTES = Object.freeze([
  ...HUMITE_EN_ROUTES,
]);

export const ALL_DOC_ROUTES = Object.freeze([
  ...ZH_DOC_ROUTES,
  ...EN_DOC_ROUTES,
]);

export const ZH_ROUTES = Object.freeze([
  '/',
  '/docs',
  '/changelog/',
  ...ZH_DOC_ROUTES,
]);

export const EN_ROUTES = Object.freeze([
  '/en/',
  '/en/docs',
  '/en/changelog/',
  ...EN_DOC_ROUTES,
]);

export const ALL_ROUTES = Object.freeze([
  ...ZH_ROUTES,
  ...EN_ROUTES,
]);

export const SITEMAP_ROUTES = Object.freeze(
  ALL_ROUTES.filter(route => route !== '/docs' && route !== '/en/docs'),
);

export const DIAGRAM_ASSETS = Object.freeze([
  '/humite-assets/diagrams/api-panorama.svg',
  '/humite-assets/diagrams/deployment-topology.svg',
  '/humite-assets/diagrams/domain-model.svg',
  '/humite-assets/diagrams/file-ops-sequence.svg',
  '/humite-assets/diagrams/reader-swimlane.svg',
  '/humite-assets/diagrams/security-chain.svg',
  '/humite-assets/diagrams/state-machines.svg',
  '/humite-assets/diagrams/upload-sequence.svg',
  '/humite-assets/diagrams/use-cases.svg',
  '/humite-assets/diagrams/vault-sequence.svg',
]);

export const STATIC_ASSETS = Object.freeze([
  '/brand/elexvx-logo-black.webp',
  '/brand/elexvx-logo-white.webp',
  '/favicon.png',
  '/favicon.svg',
  '/fonts/LICENSE.txt',
  '/fonts/source-han-sans.woff2',
  ...DIAGRAM_ASSETS,
  '/humite-assets/humite-logo.svg',
  '/humite-assets/humite-pillars.svg',
  '/humite-assets/openapi/humite-api.yaml',
  '/humite-assets/screenshots/humite-article-clipper.png',
  '/humite-assets/screenshots/humite-article-reader.png',
  '/humite-assets/screenshots/humite-articles.png',
  '/humite-assets/screenshots/humite-book-detail.png',
  '/humite-assets/screenshots/humite-book-edit.png',
  '/humite-assets/screenshots/humite-booklists.png',
  '/humite-assets/screenshots/humite-discover.png',
  '/humite-assets/screenshots/humite-knowledge-graph.png',
  '/humite-assets/screenshots/humite-library-desktop.png',
  '/humite-assets/screenshots/humite-library-filter.png',
  '/humite-assets/screenshots/humite-library-mobile.png',
  '/humite-assets/screenshots/humite-library-overview.png',
  '/humite-assets/screenshots/humite-login.png',
  '/humite-assets/screenshots/humite-notes-hub.png',
  '/humite-assets/screenshots/humite-profile.png',
  '/humite-assets/screenshots/humite-reader-notes.png',
  '/humite-assets/screenshots/humite-reader-pdf.png',
  '/humite-assets/screenshots/humite-reader.png',
  '/humite-assets/screenshots/humite-reading-essay.png',
  '/humite-assets/screenshots/humite-search-global.png',
  '/humite-assets/screenshots/humite-settings-advanced.png',
  '/humite-assets/screenshots/humite-settings-ai.png',
  '/humite-assets/screenshots/humite-settings-roles.png',
  '/humite-assets/screenshots/humite-settings-roots.png',
  '/humite-assets/screenshots/humite-settings-security.png',
  '/humite-assets/screenshots/humite-settings-site.png',
  '/humite-assets/screenshots/humite-settings-transfer.png',
  '/humite-assets/screenshots/humite-settings-updates.png',
  '/humite-assets/screenshots/humite-setup.png',
  '/humite-assets/screenshots/humite-upload-dialog.png',
  '/humite-assets/screenshots/humite-upload-review.png',
  '/humite-assets/screenshots/humite-vault-onboarding.png',
  '/humite-assets/screenshots/humite-vault-unlocked.png',
  '/humite-assets/screenshots/ming-library-courtyard.png',
  '/humite-assets/screenshots/ming-library-gate.png',
  '/humite-assets/screenshots/ming-library-hall.png',
  '/humite-assets/screenshots/ming-library-reading-card.png',
  '/humite-assets/screenshots/ming-library-shelf.png',
  '/humite-assets/screenshots/ming-library-upper.png',
  '/images/footer/public-security.png',
  '/images/projects/library.jpg',
  '/og/home-zh.png',
  '/og/home-en.png',
  '/og/humite-zh.png',
  '/og/humite-en.png',
]);

export const RAW_MARKDOWN_PATHS = Object.freeze([
  ...['zh', 'en'].flatMap(locale =>
    HUMITE_SLUGS.map(slug => `/markdown/${locale}/humite/${slug}.md`),
  ),
]);

export const LEGACY_FORBIDDEN_FILES = Object.freeze([
  'llms.txt',
  'llms-full.txt',
  'llms.en.txt',
  'llms-full.en.txt',
]);

export const ELEXVX_REACTION_EXPRESSIONS = Object.freeze([
  'happy',
  'wink',
  'surprised',
  'love',
  'cheeky',
  'sleepy',
]);

export function normalizeRoute(route) {
  const clean = String(route || '/').split('#')[0].split('?')[0];
  if (clean === '/' || clean === '') return '/';
  return clean.replace(/\/+$/, '') || '/';
}

export function canonicalRoute(route) {
  const clean = normalizeRoute(route);
  if (clean === '/docs') return '/humite/';
  if (clean === '/en/docs') return '/en/humite/';
  if (clean === '/en') return '/en/';
  if (clean === '/humite' || clean === '/en/humite') return `${clean}/`;
  return route.endsWith('/') ? route : clean;
}

export function distHtmlCandidates(route) {
  const clean = String(route || '/').split('#')[0].split('?')[0];
  const stem = clean.replace(/^\/+/, '').replace(/\/+$/, '');
  if (!stem) return ['index.html'];
  return [`${stem}/index.html`, `${stem}.html`];
}
