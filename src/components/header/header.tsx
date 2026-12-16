'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useSearchContext } from 'fumadocs-ui/contexts/search';
import { useDocsLocale } from '@/components/providers';
import { LanguageSwitcher } from '@/components/i18n/language-switcher';
import { ThemeSwitcher } from '@/components/theme/theme-switcher';
import { Icon } from '@/components/ui/icon';
import { Button } from '@/components/ui/button';
import { DesktopMenuPanel } from './desktop-menu-panel';
import { getHeaderMenuGroups, type NavigationGroup } from './navigation-data';
import { useHeaderMenus } from './use-header-menus';

function BrandMark() {
  return (
    <span className="brand-logo" aria-hidden="true">
      <img className="logo-dark" src="/brand/elexvx-logo-white.webp" width="96" height="22" alt="" />
      <img className="logo-light" src="/brand/elexvx-logo-black.webp" width="96" height="22" alt="" />
    </span>
  );
}

export function Header({
  onSearch,
  onMenu,
  home,
  missing = false,
  menuOpen,
  light,
  onTheme,
}: {
  onSearch: () => void;
  onMenu: () => void;
  home: boolean;
  missing?: boolean;
  menuOpen: boolean;
  light: boolean;
  onTheme: () => void;
}) {
  const { locale, t, href, basePath, modules } = useDocsLocale();
  const { hotKey } = useSearchContext();
  const normalizedBase = basePath.replace(/\/$/, '') || '/';
  const groups = useMemo(() => getHeaderMenuGroups(modules), [modules]);

  const {
    openGroup,
    panelGroup,
    panelContentVisible,
    navRef,
    activateGroup,
    openGroupAndFocusFirstLink,
    scheduleOpen,
    cancelScheduledOpen,
    closeDesktopMenu,
    scheduleClose,
    cancelScheduledClose,
  } = useHeaderMenus(groups, basePath);

  const isDocs =
    !home &&
    !missing &&
    (normalizedBase === '/humite' || normalizedBase.startsWith('/humite/'));
  const isChangelog =
    !home &&
    !missing &&
    (normalizedBase === '/changelog' || normalizedBase.startsWith('/changelog/'));

  const navOrder: Array<
    | { kind: 'link'; id: string; label: string; to: string; active: boolean }
    | { kind: 'group'; group: NavigationGroup; active: boolean }
  > = [
    { kind: 'link', id: 'home', label: '首页', to: '/', active: home },
    { kind: 'group', group: groups[0], active: isDocs },
    { kind: 'link', id: 'changelog', label: '更新日志', to: '/changelog/', active: isChangelog },
  ];

  return (
    <header
      className={'global-nav' + (openGroup ? ' is-menu-open' : '')}
      ref={navRef}
      onMouseEnter={cancelScheduledClose}
      onMouseLeave={scheduleClose}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) closeDesktopMenu();
      }}
    >
      <div className="global-nav-inner">
        <Link
          className="brand-lockup"
          href={href('/')}
          aria-label={t('Elexvx 项目文档首页')}
          onClick={closeDesktopMenu}
        >
          <BrandMark />
        </Link>

        <nav className="desktop-nav" aria-label={t('主导航')}>
          {navOrder.map(entry => {
            if (entry.kind === 'link') {
              return (
                <Link
                  key={entry.id}
                  className={'nav-link' + (entry.active ? ' is-active' : '')}
                  href={href(entry.to)}
                  aria-current={entry.active ? 'page' : undefined}
                  onMouseEnter={closeDesktopMenu}
                  onClick={closeDesktopMenu}
                >
                  {t(entry.label)}
                </Link>
              );
            }
            const { group, active } = entry;
            const open = openGroup === group.id;
            return (
              <Link
                key={group.id}
                className={'nav-link' + (active ? ' is-active' : '') + (open ? ' is-open' : '')}
                href={href(group.href)}
                aria-expanded={open}
                aria-controls={open ? 'desktop-menu-panel' : undefined}
                onMouseEnter={event => scheduleOpen(group.id, event.currentTarget)}
                onMouseLeave={cancelScheduledOpen}
                onFocus={event => activateGroup(group.id, event.currentTarget)}
                onKeyDown={event => {
                  if (event.key !== 'ArrowDown') return;
                  event.preventDefault();
                  openGroupAndFocusFirstLink(group.id, event.currentTarget);
                }}
                onClick={closeDesktopMenu}
              >
                {t(group.label)}
              </Link>
            );
          })}
        </nav>

        <div className="nav-actions header-actions">
          <button
            type="button"
            className="header-search"
            onClick={() => {
              closeDesktopMenu();
              onSearch();
            }}
            aria-label={t('搜索文档')}
          >
            <Icon name="search" size={16} />
            <span className="header-search-label">{t('搜索文档')}</span>
            <span className="header-search-kbd" aria-hidden="true">
              {hotKey.map((item, index) => (
                <kbd key={index}>{item.display}</kbd>
              ))}
            </span>
          </button>

          <ThemeSwitcher />

          <LanguageSwitcher variant="compact" />

          <Button asChild variant="outline" size="sm" className="header-website">
            <a href="https://www.elexvx.com/" target="_blank" rel="noreferrer">
              <span>{t('官网')}</span>
              <Icon name="diagonal" size={14} />
            </a>
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="mobile-menu icon-button"
            onClick={onMenu}
            aria-label={menuOpen ? t('关闭目录') : t('打开目录')}
            aria-expanded={menuOpen}
          >
            <Icon name={menuOpen ? 'close' : 'menu'} size={19} />
          </Button>
        </div>
      </div>

      {panelGroup && (
        <DesktopMenuPanel
          panelGroup={panelGroup}
          openGroup={openGroup}
          panelContentVisible={panelContentVisible}
          locale={locale}
          t={t}
          href={href}
          onNavigate={closeDesktopMenu}
        />
      )}
    </header>
  );
}
