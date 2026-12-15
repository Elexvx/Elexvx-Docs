'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useDocsLocale, useDocsTheme } from '@/components/providers';
import { LanguageSwitcher } from '@/components/i18n/language-switcher';
import { getHeaderMenuGroups } from '@/components/header/navigation-data';
import { Button } from '@/components/ui/button';
import { copyrightYear } from '../../../site.config.mjs';

export function Footer({ light, onTheme }: { light: boolean; onTheme: () => void }) {
  const { locale, t, href, modules } = useDocsLocale();
  const { mode } = useDocsTheme();
  const columns = useMemo(
    () =>
      getHeaderMenuGroups(modules).map(group => [
        {
          id: 'footer-links-' + group.id,
          title: t(group.label),
          links: [
            ...group.columns.flatMap(column => column.links),
            ...(group.id === 'docs'
              ? [{ label: '站点地图', href: '/sitemap.xml', raw: true }]
              : []),
          ],
        },
      ]),
    [modules, t],
  );

  const [expanded, setExpanded] = useState<string[]>([]);
  const isAuto = mode === 'auto';
  const currentModeLabel = isAuto
    ? t(light ? '自动（浅色）' : '自动（深色）')
    : t(light ? '浅色模式' : '深色模式');
  const themeAriaLabel = isAuto
    ? t(light ? '自动浅色模式' : '自动深色模式')
    : t(light ? '手动浅色模式' : '手动深色模式');
  const themeTitle = isAuto
    ? t('主题随本地日出日落自动切换，点击可切换为手动模式。')
    : t(
        light
          ? '当前为手动浅色模式，点击可切换或恢复日夜自动切换。'
          : '当前为手动深色模式，点击可切换或恢复日夜自动切换。',
      );

  return (
    <footer className="site-footer footer-landscape" id="site-footer">
      <div className="footer-inner">
        <div className="footer-main">
          <div className="footer-intro">
            <Link className="footer-brand" href={href('/')} aria-label={t('Elexvx 文档首页')}>
              <span className="brand-logo footer-brand-logo" aria-hidden="true">
                <img
                  className="logo-dark"
                  src="/brand/elexvx-logo-white.webp"
                  width="112"
                  height="26"
                  alt=""
                />
                <img
                  className="logo-light"
                  src="/brand/elexvx-logo-black.webp"
                  width="112"
                  height="26"
                  alt=""
                />
              </span>
            </Link>
          </div>
          <nav className="footer-columns" aria-label={t('页脚导航')}>
            {columns.map((stack, index) => (
              <div className="footer-column-stack" key={index}>
                {stack.map(column => (
                  <div
                    className={
                      'footer-column' + (expanded.includes(column.id) ? ' is-expanded' : '')
                    }
                    key={column.id}
                  >
                    <h3>
                      <span className="footer-desktop-heading">{column.title}</span>
                      <Button
                        variant="ghost"
                        className="footer-group-toggle"
                        type="button"
                        aria-expanded={expanded.includes(column.id)}
                        aria-controls={column.id}
                        onClick={() =>
                          setExpanded(groups =>
                            groups.includes(column.id)
                              ? groups.filter(id => id !== column.id)
                              : [...groups, column.id],
                          )
                        }
                      >
                        {column.title}
                        <span className="footer-plus" aria-hidden="true">
                          +
                        </span>
                      </Button>
                    </h3>
                    <div className="footer-column-links" id={column.id}>
                      {column.links.map(link =>
                        link.external || link.raw ? (
                          <a
                            href={link.href}
                            target={link.external ? '_blank' : undefined}
                            rel={link.external ? 'noopener noreferrer' : undefined}
                            key={link.href + link.label}
                          >
                            {t(link.label)}
                          </a>
                        ) : (
                          <Link href={href(link.href)} key={link.href + link.label}>
                            {t(link.label)}
                          </Link>
                        ),
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </nav>
        </div>
        <svg className="footer-wordmark" viewBox="0 0 1000 218" aria-hidden="true">
          <path d="M0 215V10H137V45H37V90H130V125H37V181H141V215Z M173 215V12H211V181H303V215Z M330 215V10H467V45H367V90H460V125H367V181H471V215Z M484 215L547 108 489 10H533L570 76 607 10H650L592 110 655 215H610L569 144 528 215Z M722 215L656 10H696L743 162 788 10H828L762 215Z M828 215L891 108 834 10H878L915 76 951 10H994L937 110 1000 215H955L914 144 873 215Z" />
        </svg>
      </div>
      <div className="footer-inner footer-bottom">
        <div className="footer-legal">
          <div className="footer-identity">
            <span>
              © {copyrightYear}{' '}
              {locale === 'en'
                ? 'Designed by Hongxiang Shangdao / Elexvx®. All rights reserved.'
                : '由宏翔商道 / Elexvx® 设计，并保留所有权利。'}
            </span>
            <div className="footer-registrations" aria-label={t('网站备案信息')}>
              <a
                className="footer-registration"
                href="https://beian.miit.gov.cn/"
                target="_blank"
                rel="noopener noreferrer"
              >
                苏ICP备2025160017号
              </a>
              <a
                className="footer-registration"
                href="https://beian.mps.gov.cn/#/query/webSearch?code=32010502011583"
                target="_blank"
                rel="noopener noreferrer"
              >
                <img
                  className="footer-registration-icon"
                  src="/images/footer/public-security.png"
                  width="20"
                  height="20"
                  alt=""
                  loading="lazy"
                />
                苏公网安备32010502011583号
              </a>
            </div>
          </div>
          <div className="footer-legal-meta">
            <Button
              variant="ghost"
              type="button"
              role="switch"
              aria-checked={!light}
              aria-label={themeAriaLabel}
              title={themeTitle}
              data-theme-mode={mode}
              onClick={onTheme}
              className="footer-theme-toggle"
            >
              {currentModeLabel}
            </Button>
            <LanguageSwitcher />
          </div>
        </div>
      </div>
    </footer>
  );
}
