import { useRef } from 'react';
import { useLinkNavigate } from '@rspress/core/theme-original';
import { useLocation, usePage } from '@rspress/core/runtime';
import catalog from './generated/catalog.json';
import { messages } from './messages';
import { Icon } from './components/icon';
import { Button } from './components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './components/ui/dropdown-menu';

export type Locale = 'zh' | 'en';
export const localePath = (path: string, locale: Locale) => {
  if (!path.startsWith('/') || path.startsWith('//')) return path;
  const base = path.replace(/^\/en(?=\/|$)/, '') || '/';
  return locale === 'en' ? '/en' + base : base;
};
export function useDocsLocale() {
  const location = useLocation();
  const { page } = usePage();
  const locale: Locale = page.lang === 'en' || /^\/en(?:\/|$)/.test(location.pathname) ? 'en' : 'zh';
  const data = catalog.locales[locale];
  return { locale, ...data, href: (path: string) => localePath(path, locale),
    t: (text: string) => locale === 'en' ? messages[text] || (messages[text.trim()] ? text.replace(text.trim(), messages[text.trim()]) : text) : text,
    basePath: location.pathname.replace(/^\/en(?=\/|$)/, '') || '/',
    defaultDocsRoute: localePath('/humite/', locale),
    llmsPath: locale === 'en' ? '/llms.en.txt' : '/llms.txt',
  };
}
export function LanguageSwitcher() {
  const pointerInteraction = useRef(false);
  const navigate = useLinkNavigate();
  const location = useLocation();
  const { locale, t } = useDocsLocale();
  const changeLocale = (next: Locale) => {
      if (next === locale) return;
      try { localStorage.setItem('elexvx-docs-language', next); } catch { /* URL is authoritative. */ }
      const route = localePath(location.pathname, next);
      void navigate(route + location.search);
  };
  const options: Array<{ value: Locale; label: string }> = [
    { value: 'zh', label: '简体中文' },
    { value: 'en', label: 'English' },
  ];
  return <div className="language-switcher"
    onPointerDownCapture={() => { pointerInteraction.current = true; }}
    onKeyDownCapture={() => { pointerInteraction.current = false; }}>
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="language-trigger" aria-label={t('语言')}>
          <Icon name="language" size={16} />
          <span className="language-current">{options.find(option => option.value === locale)?.label}</span>
          <Icon name="chevron" size={12} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="language-menu"
        onCloseAutoFocus={event => { if (pointerInteraction.current) event.preventDefault(); }}>
        {options.map(option => <DropdownMenuItem
          key={option.value}
          className="language-menu-item"
          data-current={option.value === locale ? 'true' : undefined}
          onSelect={() => changeLocale(option.value)}
        >
          <span>{option.label}</span>
          {option.value === locale && <Icon name="check" size={14} />}
        </DropdownMenuItem>)}
      </DropdownMenuContent>
    </DropdownMenu>
  </div>;
}
