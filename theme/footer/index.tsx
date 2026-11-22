import { Link } from '@rspress/core/theme-original';
import { useState } from 'react';
import { useDocsLocale, LanguageSwitcher } from '../i18n';
import './index.css';
import { Button } from '../components/ui/button';

export default function Footer({ light, onTheme }: { light: boolean; onTheme: () => void }) {
  const { locale, t, href, modules, pages } = useDocsLocale();
  const columns = modules.length === 1 ? [
    [{
      id: 'footer-links-humite-core',
      title: locale === 'en' ? 'Core Features' : '核心功能',
      links: ['/humite/', '/humite/getting-started', '/humite/catalog-and-upload', '/humite/reader-and-notes', '/humite/discovery-and-ming-library', '/humite/articles-and-vault']
        .map(route => pages.find(p => p.route === route))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .map(page => ({ label: page.route === '/humite/' ? t('文档概览') : page.title, href: href(page.route) })),
    }],
    [{
      id: 'footer-links-humite-ops',
      title: locale === 'en' ? 'Admin & Deployment' : '管理与部署',
      links: ['/humite/administration', '/humite/deployment', '/humite/configuration', '/humite/operations', '/humite/troubleshooting']
        .map(route => pages.find(p => p.route === route))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .map(page => ({ label: page.title, href: href(page.route) })),
    }],
    [{
      id: 'footer-links-humite-dev',
      title: locale === 'en' ? 'Architecture & API' : '架构与接口',
      links: ['/humite/architecture', '/humite/data-and-routes', '/humite/api', '/humite/api-endpoints', '/humite/permissions', '/guide']
        .map(route => pages.find(p => p.route === route))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .map(page => ({ label: page.title, href: href(page.route) })),
    }],
  ] : modules.map(module => [{
    id: `footer-links-${module.id}`,
    title: module.name,
    links: pages
      .filter(page => page.module === module.id && page.route.split('/').filter(Boolean).length <= 2)
      .filter(page => module.id !== 'humite' || ['/humite/', '/humite/getting-started', '/humite/user-guide', '/humite/administration', '/humite/deployment', '/humite/api'].includes(page.route))
      .map(page => ({ label: page.route === `/${module.id}/` ? t('文档概览') : page.title, href: href(page.route) })),
  }]);

  const [expanded, setExpanded] = useState<string[]>([]);
  return <footer className="site-footer footer-landscape" id="site-footer">
    <div className="footer-inner">
      <div className="footer-main">
        <div className="footer-intro">
          <Link className="footer-brand" href={href('/')} aria-label={t('Elexvx 文档首页')}>
            <img src={light ? '/brand/elexvx-logo-black.webp' : '/brand/elexvx-logo-white.webp'} width="112" height="26" alt="Elexvx" />
          </Link>
          <p className="footer-description">{locale === 'en' ? 'Humite documentation. From first setup and reading workflows to architecture, APIs, and self-hosted deployment.' : 'Humite（书林）项目文档。从首次部署、日常藏书精读到架构规范、接口与容器运维，在这里找到完整答案。'}</p>
        </div>
        <nav className="footer-columns" aria-label={t('页脚导航')}>
          {columns.map((stack, index) => <div className="footer-column-stack" key={index}>
            {stack.map(column => <div className={'footer-column' + (expanded.includes(column.id) ? ' is-expanded' : '')} key={column.id}>
              <h3><span className="footer-desktop-heading">{column.title}</span>
                <Button variant="ghost" className="footer-group-toggle" type="button" aria-expanded={expanded.includes(column.id)} aria-controls={column.id}
                  onClick={() => setExpanded(groups => groups.includes(column.id) ? groups.filter(id => id !== column.id) : [...groups, column.id])}>
                  {column.title}<span className="footer-plus" aria-hidden="true">+</span>
                </Button>
              </h3>
              <div className="footer-column-links" id={column.id}>
                {column.links.map(link => <Link href={link.href} key={link.href}>{link.label}</Link>)}
              </div>
            </div>)}
          </div>)}
        </nav>
      </div>
      <svg className="footer-wordmark" viewBox="0 0 1000 218" aria-hidden="true"><path d="M0 215V10H137V45H37V90H130V125H37V181H141V215Z M173 215V12H211V181H303V215Z M330 215V10H467V45H367V90H460V125H367V181H471V215Z M484 215L547 108 489 10H533L570 76 607 10H650L592 110 655 215H610L569 144 528 215Z M722 215L656 10H696L743 162 788 10H828L762 215Z M828 215L891 108 834 10H878L915 76 951 10H994L937 110 1000 215H955L914 144 873 215Z" /></svg>
    </div>
    <div className="footer-inner footer-bottom">
      <div className="footer-legal">
        <div className="footer-identity">
          <span>© {new Date().getFullYear()} {locale === 'en' ? 'Designed by Hongxiang Shangdao / Elexvx®. All rights reserved.' : '由宏翔商道 / Elexvx® 设计，并保留所有权利。'}</span>
          <div className="footer-registrations" aria-label={t('网站备案信息')}>
            <Link className="footer-registration" href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">苏ICP备2025160017号</Link>
            <Link className="footer-registration" href="https://beian.mps.gov.cn/#/query/webSearch?code=32010502011583" target="_blank" rel="noopener noreferrer">
              <img className="footer-registration-icon" src="/images/footer/public-security.png" width="20" height="20" alt="" loading="lazy" />苏公网安备32010502011583号
            </Link>
          </div>
        </div>
        <div className="footer-legal-meta">
          <Button variant="ghost" type="button" role="switch" aria-checked={!light} aria-label={t('深色模式')} onClick={onTheme} className="footer-theme-toggle">{t(light ? '浅色模式' : '深色模式')}</Button>
          <LanguageSwitcher />
        </div>
      </div>
    </div>
  </footer>;
}
