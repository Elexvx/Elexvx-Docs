'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { RootProvider } from 'fumadocs-ui/provider/next';
import { useI18n } from 'fumadocs-ui/contexts/i18n';
import { StaticSearchDialog } from '@/components/search/static-search-dialog';
import { i18nUI, localePath, stripLocalePrefix, type Locale } from '@/lib/i18n';
import { translate } from '@/lib/messages';
import { getModules, type ModuleInfo } from '@/lib/modules';
import {
  DEFAULT_SUN_LOCATION,
  THEME_STORAGE_KEY,
  getGrantedSunLocation,
  getNextThemeMode,
  getSolarTheme,
  isSunLocation,
  type ColorTheme,
  type SunLocation,
  type ThemeMode,
} from '@/lib/solar-theme';
import { useRouteScroll } from '@/lib/use-route-scroll';

interface DocsLocaleContextValue {
  locale: Locale;
  t: (text: string) => string;
  href: (path: string) => string;
  modules: ModuleInfo[];
  basePath: string;
  defaultDocsRoute: string;
}

interface DocsThemeContextValue {
  light: boolean;
  theme: ColorTheme;
  mode: ThemeMode;
  toggleTheme: () => void;
  cycleThemeMode: () => void;
  setThemeMode: (mode: ThemeMode) => void;
}

const AUTOMATIC_THEME_REFRESH_INTERVAL_MS = 60_000;

const LocaleContext = createContext<DocsLocaleContextValue>({
  locale: 'zh',
  t: text => text,
  href: path => path,
  modules: getModules('zh'),
  basePath: '/',
  defaultDocsRoute: '/humite/',
});

const ThemeContext = createContext<DocsThemeContextValue>({
  light: false,
  theme: 'dark',
  mode: 'auto',
  toggleTheme: () => {},
  cycleThemeMode: () => {},
  setThemeMode: () => {},
});

function readStoredThemeMode(): ThemeMode | null {
  try {
    const storedMode = window.localStorage.getItem(THEME_STORAGE_KEY);
    return storedMode === 'auto' || storedMode === 'light' || storedMode === 'dark'
      ? storedMode
      : null;
  } catch {
    return null;
  }
}

function applyThemeDom(theme: ColorTheme, mode: ThemeMode) {
  if (typeof document === 'undefined') return;
  const isLight = theme === 'light';
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.themeMode = mode;
  document.documentElement.classList.toggle('dark', !isLight);
  document.documentElement.classList.toggle('light', isLight);
  document.documentElement.style.colorScheme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', isLight ? '#ffffff' : '#000000');
  }
}

const emptySubscribe = () => () => {};

function InnerProviders({
  locale,
  basePath,
  hydrated,
  children,
}: {
  locale: Locale;
  basePath: string;
  hydrated: boolean;
  children: ReactNode;
}) {
  useRouteScroll();

  const { locale: i18nLocale } = useI18n();
  const activeLocale: Locale = i18nLocale === 'en' ? 'en' : locale;

  const [theme, setThemeState] = useState<ColorTheme>('dark');
  const [mode, setModeState] = useState<ThemeMode>('auto');
  const modeRef = useRef<ThemeMode>('auto');
  const sunLocationRef = useRef<SunLocation>(DEFAULT_SUN_LOCATION);

  const applyMode = useCallback((nextMode: ThemeMode) => {
    modeRef.current = nextMode;
    setModeState(nextMode);
    const nextTheme =
      nextMode === 'auto' ? getSolarTheme(new Date(), sunLocationRef.current) : nextMode;
    setThemeState(nextTheme);
    applyThemeDom(nextTheme, nextMode);
  }, []);

  useEffect(() => {
    applyMode(readStoredThemeMode() ?? 'auto');

    const applyAutomaticTheme = () => {
      if (modeRef.current !== 'auto') return;
      const nextTheme = getSolarTheme(new Date(), sunLocationRef.current);
      setThemeState(nextTheme);
      applyThemeDom(nextTheme, 'auto');
    };

    const handleStoredTheme = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY) return;
      const nextMode: ThemeMode =
        event.newValue === 'light' || event.newValue === 'dark' || event.newValue === 'auto'
          ? event.newValue
          : 'auto';
      applyMode(nextMode);
    };

    void getGrantedSunLocation().then(location => {
      if (!isSunLocation(location) || modeRef.current !== 'auto') return;
      sunLocationRef.current = location;
      applyAutomaticTheme();
    });

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') applyAutomaticTheme();
    };

    const timer = window.setInterval(applyAutomaticTheme, AUTOMATIC_THEME_REFRESH_INTERVAL_MS);
    window.addEventListener('storage', handleStoredTheme);
    window.addEventListener('focus', applyAutomaticTheme);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('storage', handleStoredTheme);
      window.removeEventListener('focus', applyAutomaticTheme);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [applyMode]);

  useEffect(() => {
    document.documentElement.lang = activeLocale === 'en' ? 'en' : 'zh-CN';
  }, [activeLocale]);

  const setThemeMode = useCallback(
    (nextMode: ThemeMode) => {
      applyMode(nextMode);
      try {
        if (nextMode === 'auto') {
          window.localStorage.removeItem(THEME_STORAGE_KEY);
        } else {
          window.localStorage.setItem(THEME_STORAGE_KEY, nextMode);
        }
      } catch {
        /* Theme switching remains functional when localStorage is blocked. */
      }
    },
    [applyMode],
  );

  const cycleThemeMode = useCallback(() => {
    const solarTheme = getSolarTheme(new Date(), sunLocationRef.current);
    setThemeMode(getNextThemeMode(modeRef.current, solarTheme));
  }, [setThemeMode]);

  const light = hydrated && theme === 'light';

  const localeValue = useMemo<DocsLocaleContextValue>(
    () => ({
      locale: activeLocale,
      t: text => translate(text, activeLocale),
      href: path => localePath(path, activeLocale),
      modules: getModules(activeLocale),
      basePath,
      defaultDocsRoute: localePath('/humite/', activeLocale),
    }),
    [activeLocale, basePath],
  );

  const themeValue = useMemo<DocsThemeContextValue>(
    () => ({
      light,
      theme: hydrated ? theme : 'dark',
      mode: hydrated ? mode : 'auto',
      toggleTheme: cycleThemeMode,
      cycleThemeMode,
      setThemeMode,
    }),
    [light, hydrated, theme, mode, cycleThemeMode, setThemeMode],
  );

  return (
    <LocaleContext.Provider value={localeValue}>
      <ThemeContext.Provider value={themeValue}>{children}</ThemeContext.Provider>
    </LocaleContext.Provider>
  );
}

export function Providers({
  locale: initialLocale,
  pathnameMode = 'live',
  children,
}: {
  locale: Locale;
  pathnameMode?: 'live' | 'defer-until-hydrated';
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname() || '/';
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const locale: Locale =
    hydrated && /^\/en(?:\/|$)/.test(pathname) ? 'en' : initialLocale;
  const effectivePathname =
    pathnameMode === 'defer-until-hydrated' && !hydrated ? '/' : pathname;
  const basePath = stripLocalePrefix(effectivePathname);

  const onLocaleChange = useCallback(
    (next: string) => {
      const nextLocale: Locale = next === 'en' ? 'en' : 'zh';
      if (nextLocale === locale) return;
      try {
        localStorage.setItem('elexvx-docs-language', nextLocale);
      } catch {
        /* URL is authoritative. */
      }
      const route = localePath(pathname, nextLocale);
      const search = typeof window !== 'undefined' ? window.location.search : '';
      router.push(route + search);
    },
    [locale, pathname, router],
  );

  const i18nConfig = useMemo(
    () => ({
      ...i18nUI.provider(locale),
      onLocaleChange,
    }),
    [locale, onLocaleChange],
  );

  const searchLinks = useMemo<[string, string][]>(
    () => [
      [translate('文档概览', locale), localePath('/humite/', locale)],
      [
        translate('安装与首次使用（零基础指南）', locale),
        localePath('/humite/getting-started', locale),
      ],
      [translate('API 参考', locale), localePath('/humite/api', locale)],
      [translate('更新日志', locale), localePath('/changelog/', locale)],
    ],
    [locale],
  );

  return (
    <RootProvider
      i18n={i18nConfig}
      search={{
        SearchDialog: StaticSearchDialog,
        options: {
          api: '/api/search',
        },
        links: searchLinks,
      }}
      theme={{
        enabled: false,
      }}
    >
      <InnerProviders locale={locale} basePath={basePath} hydrated={hydrated}>
        {children}
      </InnerProviders>
    </RootProvider>
  );
}

export function useDocsLocale() {
  return useContext(LocaleContext);
}

export function useDocsTheme() {
  return useContext(ThemeContext);
}
