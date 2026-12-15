import {
  getModulesForLocale,
  type Locale,
  type SiteModuleInfo,
} from './site-contract.mjs';

export type ModuleInfo = SiteModuleInfo;

export function getModules(locale: Locale): ModuleInfo[] {
  return getModulesForLocale(locale);
}
