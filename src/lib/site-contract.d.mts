export type Locale = 'zh' | 'en';

export interface SiteModuleInfo {
  id: 'humite';
  name: string;
  title: string;
  number: string;
  label: string;
  en: string;
  icon: string;
  description: string;
  summary: string;
  repo: string;
  tags: string[];
  route: string;
}

export const supportedLocales: readonly ['zh', 'en'];
export const CHARS_PER_READ_MINUTE: number;
export const UNLISTED_PAGE_SORT_RANK: number;
export const wideReferenceRoutes: ReadonlySet<string>;

export function stripLocalePrefix(pathname: string): string;
export function localePath(route: string, locale: Locale): string;
export function canonicalRoute(route: string): string;
export function getModulesForLocale(locale: Locale): SiteModuleInfo[];

export const modulesZh: SiteModuleInfo[];
export const modulesEn: SiteModuleInfo[];
