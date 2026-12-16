'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useSearchContext } from 'fumadocs-ui/contexts/search';
import { useDocsLocale, useDocsTheme } from '@/components/providers';
import { Header } from '@/components/header/header';
import { Footer } from '@/components/footer/footer';
import { MobileDrawer } from '@/components/shell/mobile-drawer';

export function SiteShell({
  variant,
  children,
}: {
  variant: 'home' | 'missing' | 'changelog';
  children: ReactNode;
}) {
  const pathname = usePathname() || '/';
  const { t } = useDocsLocale();
  const { light, toggleTheme } = useDocsTheme();
  const { setOpenSearch } = useSearchContext();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    function keyboard(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        setMenuOpen(false);
      }
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    }
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const home = variant === 'home';
  const missing = variant === 'missing';
  const layoutClass = home ? 'is-landing' : missing ? 'is-missing' : 'is-changelog';

  return (
    <div id="top" className={`atlas-site reference-layout ${layoutClass}`}>
      <a className="skip-link" href="#main-content">
        {t('跳到正文')}
      </a>
      <Header
        light={light}
        onTheme={toggleTheme}
        onSearch={() => {
          setMenuOpen(false);
          setOpenSearch(true);
        }}
        onMenu={() => setMenuOpen(value => !value)}
        home={home}
        missing={missing}
        menuOpen={menuOpen}
      />
      <MobileDrawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        home={home}
      />
      {children}
      <div className="footer-frame">
        <Footer />
      </div>
    </div>
  );
}
