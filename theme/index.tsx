import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentPropsWithoutRef } from 'react';
import { useHead, useLocation, useNavigate, usePage } from '@rspress/core/runtime';
import { DocContent, Link, useLinkNavigate } from '@rspress/core/theme-original';
import catalog from './generated/catalog.json';
import { useDocsLocale, LanguageSwitcher, localePath } from './i18n';
import { siteOrigin } from '../site.config.mjs';
import './shadcn.css';
import './index.css';
import './brand-integration.css';
import SignalHeroTitle from './landing/SignalHeroTitle';
import ElexvxMark from './landing/ElexvxMark';
import './landing/native-animation.css';
import './landing/index.css';
import Footer from './footer';
import { useRouteScroll } from './use-route-scroll';
import { Icon } from './components/icon';
import { Button } from './components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './components/ui/dialog';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from './components/ui/sheet';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from './components/ui/dropdown-menu';
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from './components/ui/collapsible';
import { Command, CommandInput, CommandList, CommandItem, CommandEmpty } from './components/ui/command';
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from './components/ui/tooltip';
import './components/ui-integration.css';
import './surfaces.css';
import './markdown.css';

export * from '@rspress/core/theme-original';
export { Tabs, Tab, Card, CardGrid } from './components/mdx';

type Project = (typeof catalog.modules)[number];
type Page = (typeof catalog.pages)[number];
type SearchPage = Page & { content: string };
const normalized = (value: string) => value.replace(/\/$/, '') || '/';
const projectIcons = { humite: 'library', vocabulary: 'language', framework: 'layers' } as const;

function Mark() {
  return <span className="brand-logo" aria-hidden="true"><img className="logo-dark" src="/brand/elexvx-logo-white.webp" width="100" height="22" alt="" /><img className="logo-light" src="/brand/elexvx-logo-black.webp" width="100" height="22" alt="" /></span>;
}

function Header({ onSearch, onMenu, home, menuOpen, light, onTheme }: { onSearch: () => void; onMenu: () => void; home: boolean; menuOpen: boolean; light: boolean; onTheme: () => void }) {
  const { t, href, modules, defaultDocsRoute, basePath, llmsPath } = useDocsLocale();
  const docsActive = !home && !['/guide', '/markdown'].includes(basePath);
  return <header className="site-header">
    <div className="header-inner">
      <Link className="brand" href={href('/')} aria-label={t('Elexvx 项目文档首页')}><Mark /></Link>
      <nav className="top-nav" aria-label={t('主导航')}>
        <Link className={home ? 'active' : ''} href={href('/')} aria-current={home ? 'page' : undefined}>{t('首页')}</Link>
        {modules.length > 1 ? (
          <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" className={'nav-menu-trigger ' + (docsActive ? 'active' : '')}>{t('文档 ')}<Icon name="chevron" size={12} /></Button></DropdownMenuTrigger><DropdownMenuContent align="start" sideOffset={12} className="nav-menu-content">{modules.map(module => <DropdownMenuItem asChild key={module.id}><Link href={href('/' + module.id + '/')}><strong>{module.name}</strong><span>{module.label}</span></Link></DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>
        ) : (
          <Link className={docsActive ? 'active' : ''} href={defaultDocsRoute} aria-current={docsActive ? 'page' : undefined}>{t('文档')}</Link>
        )}
        <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" className={'nav-menu-trigger ' + (['/guide', '/markdown'].includes(basePath) ? 'active' : '')}>{t('资源 ')}<Icon name="chevron" size={12} /></Button></DropdownMenuTrigger><DropdownMenuContent align="start" sideOffset={12} className="nav-menu-content"><DropdownMenuItem asChild><Link href={href('/guide')}><strong>{t('文档指南')}</strong><span>{t('内容范围与维护方式')}</span></Link></DropdownMenuItem><DropdownMenuItem asChild><Link href={href('/markdown')}><strong>{t('Markdown 编写指南')}</strong><span>{t('格式、组件与实际效果')}</span></Link></DropdownMenuItem><DropdownMenuItem asChild><a href={llmsPath}><strong>{t('Markdown 索引')}</strong><span>{t('面向工具与智能体')}</span></a></DropdownMenuItem></DropdownMenuContent></DropdownMenu>
      </nav>
      <div className="header-actions">
        <LanguageSwitcher />
        <Button asChild className="header-website pill-button"><Link href="https://www.elexvx.com/" target="_blank" rel="noreferrer">{t('Elexvx 官网 ')}<Icon name="diagonal" size={14} /></Link></Button>
        <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" className="icon-button" onClick={onTheme} aria-label={light ? t('切换为深色模式') : t('切换为浅色模式')}><Icon name={light ? 'moon' : 'sun'} size={19} /></Button></TooltipTrigger><TooltipContent sideOffset={8}>{light ? t('切换为深色模式') : t('切换为浅色模式')}</TooltipContent></Tooltip>
        <Button variant="ghost" size="icon" className="icon-button header-search" onClick={onSearch} aria-label={t('搜索文档')}><span className="header-search-label">{t('搜索文档')}</span><Icon name="search" size={19} /></Button>
        <Button variant="ghost" size="icon" className="mobile-menu icon-button" onClick={onMenu} aria-label={menuOpen ? t('关闭目录') : t('打开目录')} aria-expanded={menuOpen}><Icon name={menuOpen ? 'close' : 'menu'} /></Button>
      </div>
    </div>
  </header>;
}

function AnimatedHome() {
  const { t, href, modules, defaultDocsRoute } = useDocsLocale();
  return <main id="main-content" className="landing-main">
    <section className="landing-hero" data-devday-banner="" aria-labelledby="landing-title">
      <h1 id="landing-title" className="sr-only">{t('Elexvx 开发者文档')}</h1>
      <div className="devday-copy" data-astro-cid-bkecleup="">
        <div className="devday-wordmark" data-astro-cid-bkecleup="">
          <SignalHeroTitle />
        </div>
        <div className="landing-actions">
          <span className="devday-button-frame" data-astro-cid-bkecleup=""><Link className="devday-button landing-primary" data-astro-cid-bkecleup="" href={defaultDocsRoute}>{t('浏览文档 ')}<Icon name="arrow" size={16} /></Link>{['tl', 'tr', 'br', 'bl'].map(corner => <span key={corner} className={'devday-dot devday-dot-' + corner} data-astro-cid-bkecleup="" />)}</span>
          <Link className="landing-text-link" href="https://www.elexvx.com/" target="_blank" rel="noreferrer">{t('探索 Elexvx ')}<Icon name="diagonal" size={16} /></Link>
        </div>
      </div>
      <div className="devday-character" data-astro-cid-bkecleup=""><ElexvxMark /></div>
    </section>
    <section className="landing-projects" id="projects" aria-label={t('项目文档')}>
      {modules.map(module => <Link className={'landing-image-card landing-project landing-project-' + module.id} href={href('/' + module.id + '/')} key={module.id}><Icon name={projectIcons[module.id as keyof typeof projectIcons] ?? 'book'} size={24} /><div><h2>{module.name}</h2><p>{module.description}</p></div><span>{module.label} <Icon name="arrow" size={16} /></span></Link>)}
    </section>
  </main>;
}

function ProjectTabs({ current }: { current?: string }) {
  const { t, href, modules } = useDocsLocale();
  return <nav className="module-tabs" aria-label={t('项目切换')}><div>{modules.map(m => <Link href={href('/' + m.id + '/')} className={current === m.id ? 'current' : ''} key={m.id} aria-current={current === m.id ? 'page' : undefined}>{m.name}</Link>)}</div></nav>;
}

function ResourceTabs() {
  const { t, href, basePath } = useDocsLocale();
  const items = [
    { path: '/guide', label: t('文档指南') },
    { path: '/markdown', label: t('Markdown 编写指南') },
  ];
  return <nav className="module-tabs resource-tabs" aria-label={t('资源导航')}><div>
    {items.map(item => <Link key={item.path} href={href(item.path)} className={basePath === item.path ? 'current' : ''} aria-current={basePath === item.path ? 'page' : undefined}>{item.label}</Link>)}
  </div></nav>;
}

function Sidebar({ module, current, onNavigate }: { module?: Project; current: string; onNavigate?: () => void }) {
  const { t, href, pages } = useDocsLocale();
  const modulePages = pages.filter(p => p.module === (module?.id || 'guide'));
  const overviewPage = modulePages.find(p => p.route.endsWith('/')) || modulePages[0];
  const overviewPath = overviewPage?.route || '';
  const overviewActive = normalized(current) === normalized(overviewPath);
  const primary = modulePages.filter(p => !p.reference);
  const reference = modulePages.filter(p => p.reference);
  const sidebarRef = useRef<HTMLElement>(null);
  const previousModule = useRef(module?.id);
  const [referenceOpen, setReferenceOpen] = useState(current.includes('/reference/'));
  useEffect(() => {
    if (current.includes('/reference/')) setReferenceOpen(true);
  }, [current]);
  useLayoutEffect(() => {
    const sidebar = sidebarRef.current;
    if (!sidebar || !sidebar.clientHeight) return;
    if (previousModule.current !== module?.id) {
      sidebar.scrollTop = 0;
      previousModule.current = module?.id;
    }
    const selected = sidebar.querySelector<HTMLElement>('[aria-current="page"]');
    if (!selected || !selected.getClientRects().length) return;
    const bounds = sidebar.getBoundingClientRect();
    const item = selected.getBoundingClientRect();
    // Scroll only the directory: scrollIntoView can also move the article.
    const inset = 16;
    if (item.top < bounds.top + inset) {
      sidebar.scrollTop += item.top - bounds.top - inset;
    } else if (item.bottom > bounds.bottom - inset) {
      sidebar.scrollTop += item.bottom - bounds.bottom + inset;
    }
  }, [current, module?.id, referenceOpen]);
  const groups = module?.id === 'humite' ? [
    { title: t('开始使用'), slugs: ['overview', 'getting-started', 'user-guide'] },
    { title: t('核心功能'), slugs: ['catalog-and-upload', 'reader-and-notes', 'discovery-and-ming-library', 'articles-and-vault'] },
    { title: t('管理与部署'), slugs: ['administration', 'deployment', 'configuration', 'operations', 'upgrading', 'troubleshooting'] },
    { title: t('架构与开发'), slugs: ['architecture', 'data-and-routes', 'development'] },
    { title: t('接口与权限'), slugs: ['api', 'api-endpoints', 'permissions'] },
    { title: t('版本与资源'), slugs: ['qa-checklist', 'release-verification', 'clean-code-audit', 'screenshot-credits'] },
  ] : [
    { title: t('开始使用'), slugs: ['quick-start'] },
    { title: t('使用与开发'), slugs: ['usage', 'wordbook', 'structure', 'architecture', 'development', 'configuration'] },
    { title: t('接口参考'), slugs: ['api', 'api-catalog'] },
    { title: t('部署与维护'), slugs: ['deployment', 'troubleshooting'] },
  ];
  const slugOf = (p: Page) => p.route.endsWith('/') ? 'index' : p.route.split('/').pop()!;
  const groupedSlugs = new Set(groups.flatMap(group => group.slugs));
  const otherSlugs = primary.map(slugOf).filter(slug => slug !== 'index' && !groupedSlugs.has(slug));
  if (otherSlugs.length) groups.push({ title: t('更多文档'), slugs: otherSlugs });
  const item = (p: Page) => <Link key={p.route} href={href(p.route)} className={normalized(current) === normalized(p.route) ? 'current' : ''} aria-current={normalized(current) === normalized(p.route) ? 'page' : undefined} onClick={onNavigate}>{p.title.replace(/\s*文档$/, '')}</Link>;
  return <aside ref={sidebarRef} className="doc-sidebar" aria-label={t('文档目录')}>
    <Link className={'sidebar-overview ' + (overviewActive ? 'current' : '')} href={href(overviewPath)} aria-current={overviewActive ? 'page' : undefined} onClick={onNavigate}>{overviewPage?.title}</Link>
    <nav className="sidebar-nav">{module ? groups.map(group => { const entries = primary.filter(p => group.slugs.includes(slugOf(p))); return entries.length > 0 && <div className="sidebar-group" key={group.title}><h3>{group.title}</h3>{entries.map(item)}</div>; }) : primary.filter(p => normalized(p.route) !== normalized(overviewPath)).map(item)}{reference.length > 0 && <Collapsible className="reference-nav" open={referenceOpen} onOpenChange={setReferenceOpen}><CollapsibleTrigger asChild><Button variant="ghost" className="reference-trigger">{t('扩展参考 ')}<span>{reference.length}</span><Icon name="chevron" size={12} /></Button></CollapsibleTrigger><CollapsibleContent>{reference.map(item)}</CollapsibleContent></Collapsible>}</nav>
  </aside>;
}

function MobileDrawer({ open, onClose, module, current, home }: { open: boolean; onClose: () => void; module?: Project; current: string; home: boolean }) {
  const { t, href, modules, defaultDocsRoute } = useDocsLocale();
  return <Sheet open={open} onOpenChange={value => { if (!value) onClose(); }}>
    <SheetContent className="mobile-drawer" showCloseButton={false} onCloseAutoFocus={event => { event.preventDefault(); document.querySelector<HTMLButtonElement>('.mobile-menu')?.focus(); }}>
    <div className="mobile-drawer-title"><SheetTitle>{t('文档目录')}</SheetTitle><Button variant="ghost" size="icon" onClick={onClose} aria-label={t('关闭目录')}><Icon name="close" /></Button></div>
    <SheetDescription className="sr-only">{t('选择项目并浏览当前项目的文档。')}</SheetDescription>
    <nav aria-label={t('移动主导航')}><Link href={href('/')} onClick={onClose}>{t('首页')}</Link><Link href={defaultDocsRoute} onClick={onClose}>{t('文档')}</Link><Link href={href('/guide')} onClick={onClose}>{t('维护指南')}</Link></nav>
    {!home && modules.length > 1 && <nav className="mobile-product-tabs" aria-label={t('移动项目切换')}>{modules.map(m => <Link key={m.id} href={href('/' + m.id + '/')} onClick={onClose} aria-current={module?.id === m.id ? 'page' : undefined}>{m.name}</Link>)}</nav>}
    {home ? <div className="mobile-project-links">{modules.map(m => <Link key={m.id} href={href('/' + m.id + '/')} onClick={onClose}><span>{m.number}</span>{m.name}<Icon name="arrow" size={18} /></Link>)}</div> : <Sidebar module={module} current={current} onNavigate={onClose} />}
  </SheetContent></Sheet>;
}

function CopyPage({ current }: { current?: Page }) {
  const { locale, t } = useDocsLocale();
  const [state, setState] = useState(t('复制全文'));
  async function copy() {
    if (!current) return;
    try {
      const response = await fetch('/markdown/' + locale + '/' + current.file.replace(/\.mdx?$/, '.md'));
      if (!response.ok) throw new Error('Page unavailable');
      await navigator.clipboard.writeText(await response.text());
      setState(t('已复制'));
    } catch { setState(t('复制失败，请重试')); }
    window.setTimeout(() => setState(t('复制全文')), 2200);
  }
  const copied = state === t('已复制');
  return <Button variant="outline" size="sm" className={'copy-page' + (copied ? ' is-copied' : '')} onClick={copy} aria-label={state} title={state}><Icon name={copied ? 'check' : 'copy'} size={14} /><span className="copy-page-label">{state}</span><span className="sr-only" role="status">{state === t('复制全文') ? '' : state}</span></Button>;
}

const documentComponents = {
  a: (props: ComponentPropsWithoutRef<'a'>) => {
    // The router intercepts same-origin links. Let the browser handle downloads.
    if (props.download != null && props.download !== false) return <a {...props} />;
    return <Link {...props} />;
  },
};

function Document({ current, module }: { current?: Page; module?: Project }) {
  const { t, href, modules, pages } = useDocsLocale();
  const { page } = usePage();
  const [active, setActive] = useState('');
  const toc = (page.toc || []).filter(h => h.depth > 1 && h.depth < 4);
  const modulePages = pages.filter(p => p.module === current?.module);
  const index = modulePages.findIndex(p => p.route === current?.route);
  const wideReference = ['/humite/api-endpoints', '/humite/permissions', '/humite/data-and-routes', '/humite/qa-checklist'].includes(current?.route || '');
  const prev = modulePages[index - 1];
  const next = modulePages[index + 1];
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const headings = Array.from(document.querySelectorAll<HTMLElement>('.doc-article h2[id], .doc-article h3[id]')).filter(node => node.getClientRects().length);
      const offset = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 144;
      let nextActive = headings[0]?.id || '';
      for (const heading of headings) if (heading.getBoundingClientRect().top <= offset + 4) nextActive = heading.id;
      setActive(previous => previous === nextActive ? previous : nextActive);
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => { window.cancelAnimationFrame(frame); window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); };
  }, [current?.route]);
  return <div className="doc-grid">
    <Sidebar module={module} current={current?.route || ''} />
    <div className="doc-content-grid">
    <main id="main-content" className="doc-main">
      <div className="mobile-page-copy"><CopyPage current={current} /></div>
      <article className={'doc-article rp-doc rspress-doc' + (wideReference ? ' doc-wide-reference' : '')}><DocContent components={documentComponents} /></article>
      <nav className="prev-next" aria-label={t('前后文档')}>{prev ? <Link href={href(prev.route)}><span>{t('← 上一篇')}</span><strong>{prev.title}</strong></Link> : <span />}{next ? <Link href={href(next.route)}><span>{t('下一篇 →')}</span><strong>{next.title}</strong></Link> : <Link href={href('/')}><span>{t('回到起点 ↗')}</span><strong>{modules.length > 1 ? t('浏览其他项目') : t('返回文档首页')}</strong></Link>}</nav>
    </main>
    <aside className="page-outline" aria-label={t('本页目录')}><nav>{toc.map(h => <Link key={h.id} href={'#' + h.id} aria-current={active === h.id ? 'location' : undefined} className={(active === h.id ? 'active ' : '') + (h.depth === 3 ? 'nested' : '')}>{h.text.replace(/<[^>]+>/g, '')}</Link>)}</nav><CopyPage current={current} /></aside>
    </div>
  </div>;
}

const indexPromises: Partial<Record<'zh' | 'en', Promise<SearchPage[]>>> = {};
function SearchDialog({ open, onClose, initialModule }: { open: boolean; onClose: () => void; initialModule?: string }) {
  const { locale, t, href, modules } = useDocsLocale();
  const navigate = useLinkNavigate();
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState('all');
  const [data, setData] = useState<SearchPage[]>([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!open) return;
    let active = true;
    setData([]); setScope(modules.length > 1 ? (initialModule || 'all') : 'all'); setQuery(''); setError(false);
    indexPromises[locale] ||= fetch(locale === 'en' ? '/search-index.en.json' : '/search-index.json').then(r => { if (!r.ok) throw Error('Search unavailable'); return r.json(); }).catch(e => { delete indexPromises[locale]; throw e; });
    indexPromises[locale]!.then(value => { if (active) setData(value); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [open, initialModule, locale, modules.length]);
  const results = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    const words = q.split(/\s+/).filter(Boolean);
    return data.filter(p => scope === 'all' || p.module === scope).map(p => {
      const title = p.title.toLocaleLowerCase();
      const content = p.content.toLocaleLowerCase();
      const score = !q ? ((p.route.endsWith('/quick-start') || p.route.endsWith('/getting-started')) ? 30 : p.route.endsWith('/') ? 20 : 0) : words.every(w => title.includes(w) || content.includes(w) || p.module.includes(w)) ? 1 + (title.includes(q) ? 30 : 0) + words.filter(w => title.includes(w)).length * 10 + (p.description.toLocaleLowerCase().includes(q) ? 5 : 0) : 0;
      return { ...p, score };
    }).filter(p => p.score > 0).sort((a, b) => b.score - a.score).slice(0, 30);
  }, [data, query, scope]);
  function excerpt(p: SearchPage) {
    const q = query.trim().toLocaleLowerCase();
    const position = q ? p.content.toLocaleLowerCase().indexOf(q) : -1;
    return position >= 0 ? (position > 35 ? '…' : '') + p.content.slice(Math.max(0, position - 35), position + 95).replace(/\n/g, ' ') + '…' : p.description;
  }
  return <Dialog open={open} onOpenChange={value => { if (!value) onClose(); }}>
    <DialogContent className="search-dialog translate-x-0 translate-y-0" showCloseButton={false} onCloseAutoFocus={event => { event.preventDefault(); document.querySelector<HTMLButtonElement>('.header-search')?.focus(); }}>
      <DialogTitle className="sr-only">{t('搜索项目文档')}</DialogTitle>
      <DialogDescription className="sr-only">{t('输入关键词，使用上下方向键选择结果，回车打开文档。')}</DialogDescription>
      <Command shouldFilter={false} label={t('搜索项目文档')}>
        <div className="search-dialog-top"><CommandInput placeholder={t('搜索配置、API、部署…')} value={query} onValueChange={setQuery} autoComplete="off" /><Button variant="ghost" size="icon" onClick={onClose} aria-label={t('关闭搜索')}><Icon name="close" size={20} /></Button></div>
        {modules.length > 1 && <div className="search-scopes" aria-label={t('搜索范围')}>{[{ id: 'all', name: t('全部项目') }, ...modules].map(m => <Button size="sm" variant={scope === m.id ? 'default' : 'outline'} key={m.id} aria-pressed={scope === m.id} onClick={() => setScope(m.id)}>{m.name}</Button>)}</div>}
        <div className="search-status" aria-live="polite">{error ? t('搜索索引加载失败，请关闭后重试。') : !data.length ? t('正在加载文档索引…') : !query ? t('推荐从这里开始') : results.length ? (locale === 'en' ? `${results.length}${results.length === 30 ? '+' : ''} matching documents` : '找到 ' + results.length + (results.length === 30 ? '+' : '') + ' 篇相关文档') : t('没有找到相关文档')}</div>
        <CommandList className="search-results" aria-label={t('搜索结果')}>
          {results.map(p => <CommandItem value={p.route} key={p.route} onSelect={() => { onClose(); void navigate(href(p.route)); }}><span className="result-module">{modules.find(m => m.id === p.module)?.name || 'Elexvx'}</span><div><h3>{p.title}</h3><p>{excerpt(p)}</p></div><Icon name="arrow" size={16} /></CommandItem>)}
          {!!data.length && !error && <CommandEmpty><p>{t('换一个关键词，再找找。')}</p><small>{t('试试「阅读器」「秘阁」或「部署」')}</small></CommandEmpty>}
        </CommandList>
        <div className="search-dialog-foot"><span><kbd>↑</kbd><kbd>↓</kbd> {t('选择')} <kbd>↵</kbd> {t('打开')}</span><span><kbd>ESC</kbd> {t('关闭')}</span></div>
      </Command>
    </DialogContent>
  </Dialog>;
}


export function Layout() {
  const { locale, t, href, modules, pages, defaultDocsRoute } = useDocsLocale();
  const { page } = usePage();
  const location = useLocation();
  const path = normalized(page.lang === 'en' ? (location.pathname.replace(/^\/en(?=\/|$)/, '') || '/') : location.pathname.replace(/\.html$/, ''));
  const home = path === '/';
  const navigate = useNavigate();
  useRouteScroll();
  const legacyDocs = path === '/docs';
  useEffect(() => { if (legacyDocs) void navigate(defaultDocsRoute, { replace: true }); }, [legacyDocs, defaultDocsRoute, navigate]);
  const current = pages.find(p => normalized(p.route) === path) || (page.lang === 'en' ? pages.find(p => normalized(p.route) === normalized(page.routePath || '')) : undefined);
  const module = modules.find(m => m.id === current?.module);
  const [light, setLight] = useState(false);
  useEffect(() => {
    let preference = false;
    try { preference = localStorage.getItem('elexvx-docs-theme') === 'light'; } catch { /* Keep the default theme when storage is unavailable. */ }
    document.documentElement.dataset.theme = preference ? 'light' : 'dark';
    document.documentElement.classList.toggle('rp-dark', !preference);
    setLight(preference);
  }, []);
  function toggleTheme() {
    const next = !light;
    setLight(next);
    document.documentElement.dataset.theme = next ? 'light' : 'dark';
    document.documentElement.classList.toggle('rp-dark', !next);
    try { localStorage.setItem('elexvx-docs-theme', next ? 'light' : 'dark'); } catch { /* Theme switching also works without storage. */ }
  }
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const missing = page.pageType === '404' || (!home && !legacyDocs && !current);
  const title = home ? t('Elexvx 开发者文档') : legacyDocs ? t('正在打开文档 · Elexvx 文档') : missing ? t('页面未找到 · Elexvx 文档') : (current?.title || page.title) + t(' · Elexvx 文档');
  const description = current?.description || t('Humite 自托管数字藏书阁的参考文档。');
  const canonical = siteOrigin + (legacyDocs ? defaultDocsRoute : current ? href(current.route) : (home ? href('/') : location.pathname));
  useHead({
    title,
    htmlAttrs: { lang: locale === 'en' ? 'en' : 'zh-CN' },
    meta: [...(legacyDocs && typeof window === 'undefined' ? [{ 'http-equiv': 'refresh', content: '0;url=' + defaultDocsRoute }] : []), { name: 'theme-color', content: light ? '#ffffff' : '#000000' }, { name: 'description', content: description }, { property: 'og:title', content: title }, { property: 'og:description', content: description }, { property: 'og:type', content: home ? 'website' : 'article' }, { property: 'og:url', content: canonical }, { name: 'robots', content: missing || legacyDocs ? 'noindex, follow' : 'index, follow' }],
    link: [{ rel: 'canonical', href: canonical }, ...(!missing && !legacyDocs ? (['zh', 'en'] as const).map(lang => ({ rel: 'alternate', hreflang: lang === 'zh' ? 'zh-CN' : 'en', href: siteOrigin + localePath(current?.route || '/', lang) })) : [])],
    script: [{ type: 'application/ld+json', innerHTML: JSON.stringify(home ? { '@context': 'https://schema.org', '@type': 'WebSite', name: t('Elexvx 文档'), url: siteOrigin, inLanguage: locale === 'en' ? 'en' : 'zh-CN', description } : { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: t('Elexvx 文档'), item: siteOrigin }, ...(module ? [{ '@type': 'ListItem', position: 2, name: module.name, item: siteOrigin + href('/' + module.id + '/') }] : []), { '@type': 'ListItem', position: module ? 3 : 2, name: current?.title || t('页面未找到'), item: canonical }] }) }],
  });
  useEffect(() => {
    function keyboard(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setMenuOpen(false); setSearchOpen(value => !value); }
      if (event.key === 'Escape') setMenuOpen(false);
    }
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  }, []);
  useEffect(() => { setSearchOpen(false); setMenuOpen(false); }, [location.pathname]);
  if (import.meta.env.SSG_MD) return <DocContent components={undefined} />;
  if (legacyDocs) return <main id="main-content" className="not-found"><h1>{t('正在打开文档')}</h1><Link href={defaultDocsRoute}>{locale === 'en' ? 'Open' : '进入'} {modules[0].name} {t('文档')}</Link></main>;
  return <TooltipProvider delayDuration={400}><div id="top" className={'atlas-site reference-layout ' + (home ? 'is-landing' : missing ? 'is-missing' : 'is-doc')}>
    <Link className="skip-link" href="#main-content">{t('跳到正文')}</Link>
    <Header light={light} onTheme={toggleTheme} onSearch={() => setSearchOpen(true)} onMenu={() => setMenuOpen(value => !value)} home={home} menuOpen={menuOpen} />
    <MobileDrawer open={menuOpen} onClose={() => setMenuOpen(false)} module={module} current={current?.route || ''} home={home} />
    {!home && (module ? <ProjectTabs current={module.id} /> : <ResourceTabs />)}
    {home ? <AnimatedHome /> : missing ? <main id="main-content" className="not-found"><span className="small-label">404</span><h1>{t('页面未找到')}</h1><p>{t('链接可能已更新。回到项目索引，或搜索你需要的内容。')}</p><Link className="text-link" href={defaultDocsRoute}>{t('进入项目文档 ')}<Icon name="arrow" /></Link><Button variant="link" className="text-link" onClick={() => setSearchOpen(true)}>{t('搜索文档 ')}<Icon name="search" size={18} /></Button></main> : <Document current={current} module={module} />}
    {(home || missing) && <div className="footer-frame"><Footer light={light} onTheme={toggleTheme} /></div>}
    <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} initialModule={module?.id} />
  </div></TooltipProvider>;
}
