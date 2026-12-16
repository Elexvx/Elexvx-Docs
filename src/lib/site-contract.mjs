export const supportedLocales = Object.freeze(['zh', 'en']);

export const CHARS_PER_READ_MINUTE = 550;
export const UNLISTED_PAGE_SORT_RANK = 1000;

export const wideReferenceRoutes = new Set([
  '/humite/api-endpoints',
  '/humite/permissions',
  '/humite/data-and-routes',
  '/humite/qa-checklist',
]);

export function stripLocalePrefix(pathname) {
  const clean = pathname.replace(/\.html(?=$|\?|#)/, '');
  const stripped = clean.replace(/^\/en(?=\/|$|\?|#)/, '');
  if (!stripped || stripped.startsWith('?') || stripped.startsWith('#')) {
    return '/' + stripped;
  }
  return stripped;
}

export function localePath(route, locale) {
  if (!route.startsWith('/') || route.startsWith('//')) return route;
  const base = stripLocalePrefix(route);
  if (locale !== 'en') return base;
  return base.startsWith('/?') || base.startsWith('/#')
    ? '/en/' + base.slice(1)
    : '/en' + base;
}

export function canonicalRoute(route) {
  const clean = route.length > 1 ? route.replace(/\/+$/, '') : route;
  if (clean === '/docs') return '/humite/';
  if (clean === '/en/docs') return '/en/humite/';
  if (clean === '/en') return '/en/';
  if (clean === '/humite' || clean === '/en/humite') return `${clean}/`;
  if (clean === '/changelog' || clean === '/en/changelog') return `${clean}/`;
  return route;
}

export function getModulesForLocale(locale) {
  const isEn = locale === 'en';
  const label = isEn ? 'Self-hosted digital library' : '自托管数字藏书阁';
  const description = isEn
    ? 'Manage 10 ebook & comic formats, read online in a 3-engine paper-toned reader, roam the 3D Ming library, clip web articles, and protect private works in an AES-256-GCM Encrypted Vault.'
    : '在自己的服务器管理 10 种格式藏书、多引擎纸感精读、三维观文藏阁漫游、网页文章剪藏与端到端加密书库。';

  return [
    {
      id: 'humite',
      name: 'Humite',
      title: 'Humite',
      number: '01',
      label,
      en: 'SELF-HOSTING',
      icon: '/humite-assets/humite-logo.svg',
      description,
      summary: description,
      repo: 'elexvx/Humite',
      tags: isEn
        ? ['Digital Library', '3D Ming Library', 'Articles & Encrypted Vault']
        : ['藏书楼', '观文藏阁', '文章与加密书库'],
      route: localePath('/humite/', locale),
    },
  ];
}

export const modulesZh = getModulesForLocale('zh');
export const modulesEn = getModulesForLocale('en');
