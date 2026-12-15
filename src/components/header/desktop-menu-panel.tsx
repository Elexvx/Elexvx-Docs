'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/ui/icon';
import type { NavigationCard, NavigationGroup } from './navigation-data';

function MenuCardLink({
  hrefValue,
  external,
  raw,
  className,
  onNavigate,
  children,
}: {
  hrefValue: string;
  external?: boolean;
  raw?: boolean;
  className: string;
  onNavigate: () => void;
  children: ReactNode;
}) {
  if (external || raw) {
    return (
      <a
        href={hrefValue}
        className={className}
        target={external ? '_blank' : undefined}
        rel={external ? 'noreferrer' : undefined}
        onClick={onNavigate}
      >
        {children}
      </a>
    );
  }
  return (
    <Link href={hrefValue} className={className} onClick={onNavigate}>
      {children}
    </Link>
  );
}

function FeaturedDocCard({
  card,
  href,
  locale,
  t,
  onNavigate,
}: {
  card: NavigationCard;
  href: (path: string) => string;
  locale: 'zh' | 'en';
  t: (text: string) => string;
  onNavigate: () => void;
}) {
  return (
    <MenuCardLink
      hrefValue={href(card.href)}
      className="desktop-menu-featured-card"
      onNavigate={onNavigate}
    >
      <div className="desktop-menu-featured-visual" aria-hidden="true">
        <svg
          className="desktop-menu-featured-orbit"
          viewBox="0 0 360 160"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
        >
          <circle cx="295" cy="26" r="102" className="orbit-ring" />
          <circle cx="295" cy="26" r="66" className="orbit-accent" />
          <path d="M 16 112 Q 168 74 348 124" className="orbit-arc" />
          <circle cx="152" cy="96" r="4" className="orbit-node" />
          <circle cx="256" cy="98" r="3" className="orbit-node" />
        </svg>
        <div className="desktop-menu-featured-meta">
          {card.eyebrow && (
            <span className="desktop-menu-featured-eyebrow">{t(card.eyebrow)}</span>
          )}
          <div className="desktop-menu-featured-emblem">
            <img src="/humite-assets/humite-logo.svg" width={28} height={28} alt="" />
            <div className="desktop-menu-featured-specs">
              <span>{locale === 'en' ? 'EPUB · PDF Reader' : 'EPUB · PDF 双引擎'}</span>
              <span>{locale === 'en' ? '3D Library · Vault' : '三维书楼 · 加密书库'}</span>
            </div>
          </div>
        </div>
        <span className="desktop-menu-featured-watermark">{card.title}</span>
      </div>
      <div className="desktop-menu-featured-body">
        <p className="desktop-menu-card-title">{t(card.title)}</p>
        <p className="desktop-menu-card-desc">{t(card.description)}</p>
      </div>
    </MenuCardLink>
  );
}

function FeatureCard({
  card,
  href,
  t,
  onNavigate,
}: {
  card: NavigationCard;
  href: (path: string) => string;
  t: (text: string) => string;
  onNavigate: () => void;
}) {
  const targetHref = card.external || card.raw ? card.href : href(card.href);

  return (
    <MenuCardLink
      hrefValue={targetHref}
      external={card.external}
      raw={card.raw}
      className="desktop-menu-card"
      onNavigate={onNavigate}
    >
      <span className="desktop-menu-card-icon" aria-hidden="true">
        <Icon name={card.icon} size={15} />
      </span>
      <p className="desktop-menu-card-title">{t(card.title)}</p>
      <p className="desktop-menu-card-desc">{t(card.description)}</p>
    </MenuCardLink>
  );
}

export function DesktopMenuPanel({
  panelGroup,
  openGroup,
  panelContentVisible,
  locale,
  t,
  href,
  onNavigate,
}: {
  panelGroup: NavigationGroup;
  openGroup: string | null;
  panelContentVisible: boolean;
  locale: 'zh' | 'en';
  t: (text: string) => string;
  href: (path: string) => string;
  onNavigate: () => void;
}) {
  const regionLabel = t('文档导航');
  const isOpen = Boolean(openGroup);

  return (
    <div
      className={'desktop-menu-panel' + (isOpen ? ' is-open' : '')}
      id="desktop-menu-panel"
      role="region"
      aria-label={regionLabel}
      aria-hidden={!isOpen}
      inert={!isOpen ? true : undefined}
    >
      <div className="desktop-menu-panel-inner">
        <div className="desktop-menu-panel-frame" key={panelGroup.id}>
          <div
            className={
              'desktop-menu-panel-content' + (!panelContentVisible ? ' is-content-hidden' : '')
            }
          >
            <p className="desktop-menu-group-label sr-only">
              {locale === 'en' ? 'Explore ' : '探索'}
              {t(panelGroup.label)}
            </p>
            <div className="desktop-menu-bento" data-count={panelGroup.cards.length}>
              {panelGroup.cards.map(card =>
                card.featured ? (
                  <FeaturedDocCard
                    key={`${panelGroup.id}-${card.href}-${card.title}`}
                    card={card}
                    href={href}
                    locale={locale}
                    t={t}
                    onNavigate={onNavigate}
                  />
                ) : (
                  <FeatureCard
                    key={`${panelGroup.id}-${card.href}-${card.title}`}
                    card={card}
                    href={href}
                    t={t}
                    onNavigate={onNavigate}
                  />
                ),
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
