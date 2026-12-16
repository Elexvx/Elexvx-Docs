'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useDocsLocale } from '@/components/providers';
import { Icon } from '@/components/ui/icon';
import { Button } from '@/components/ui/button';
import {
  fetchProductChangelogInBrowser,
  type ProductChangelogSnapshot,
} from '@/lib/github-changelog';
import { ReleaseMarkdown } from './release-markdown';

const CLIENT_CACHE_TTL_MS = 5 * 60 * 1000;
const CACHE_KEY_PREFIX = 'elexvx-changelog-v1:';

type SyncState = 'snapshot' | 'syncing' | 'live' | 'fallback';

interface CachedEntry {
  snapshot: ProductChangelogSnapshot;
  cachedAt: number;
}

function readCachedSnapshot(repo: string): CachedEntry | null {
  try {
    const raw = window.sessionStorage.getItem(`${CACHE_KEY_PREFIX}${repo}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedEntry;
    if (!parsed?.snapshot || typeof parsed.cachedAt !== 'number') return null;
    if (Date.now() - parsed.cachedAt > CLIENT_CACHE_TTL_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCachedSnapshot(repo: string, snapshot: ProductChangelogSnapshot) {
  try {
    const entry: CachedEntry = { snapshot, cachedAt: Date.now() };
    window.sessionStorage.setItem(`${CACHE_KEY_PREFIX}${repo}`, JSON.stringify(entry));
  } catch {
    /* sessionStorage may be unavailable in restricted contexts. */
  }
}

function formatReleaseDate(isoDate: string, locale: 'zh' | 'en'): string {
  if (!isoDate) return '';
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return isoDate;
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'zh-CN', {
    year: 'numeric',
    month: locale === 'en' ? 'short' : '2-digit',
    day: locale === 'en' ? 'numeric' : '2-digit',
    timeZone: 'UTC',
  }).format(new Date(ts));
}

function formatByteSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

export function ChangelogClient({
  initialSnapshots,
}: {
  initialSnapshots: ProductChangelogSnapshot[];
}) {
  const { locale, t, href, modules } = useDocsLocale();

  const initialMap = useMemo(() => {
    const map: Record<string, ProductChangelogSnapshot> = {};
    for (const item of initialSnapshots) {
      map[item.productId] = item;
    }
    return map;
  }, [initialSnapshots]);

  const [snapshots, setSnapshots] = useState<Record<string, ProductChangelogSnapshot>>(initialMap);
  const [activeProductId, setActiveProductId] = useState<string>(
    () => modules[0]?.id ?? initialSnapshots[0]?.productId ?? 'humite',
  );
  const [syncStates, setSyncStates] = useState<Record<string, SyncState>>(() => {
    const states: Record<string, SyncState> = {};
    for (const item of initialSnapshots) {
      states[item.productId] = item.releases.length > 0 ? 'snapshot' : 'fallback';
    }
    return states;
  });

  const syncedInSessionRef = useRef<Set<string>>(new Set());
  const snapshotsRef = useRef(snapshots);
  snapshotsRef.current = snapshots;

  const activeModule = useMemo(
    () => modules.find(m => m.id === activeProductId) ?? modules[0],
    [modules, activeProductId],
  );

  const syncProduct = useCallback(
    async (
      mod: { id: string; name: string; repo: string },
      { force = false }: { force?: boolean } = {},
    ) => {
      if (!mod.repo) return;

      if (!force) {
        const cached = readCachedSnapshot(mod.repo);
        if (cached) {
          setSnapshots(prev => ({ ...prev, [mod.id]: cached.snapshot }));
          setSyncStates(prev => ({ ...prev, [mod.id]: 'live' }));
          syncedInSessionRef.current.add(mod.id);
          return;
        }
      }

      setSyncStates(prev => ({ ...prev, [mod.id]: 'syncing' }));

      const liveResult = await fetchProductChangelogInBrowser(mod.id, mod.name, mod.repo);

      if (liveResult.source !== 'unavailable') {
        writeCachedSnapshot(mod.repo, liveResult);
        setSnapshots(prev => {
          const existing = prev[mod.id];
          if (liveResult.releases.length === 0 && existing && existing.releases.length > 0) {
            return prev;
          }
          return { ...prev, [mod.id]: liveResult };
        });
        setSyncStates(prev => ({ ...prev, [mod.id]: 'live' }));
        syncedInSessionRef.current.add(mod.id);
        return;
      }

      const currentSnapshot = snapshotsRef.current[mod.id];
      setSyncStates(prev => ({
        ...prev,
        [mod.id]: currentSnapshot && currentSnapshot.releases.length > 0 ? 'fallback' : 'fallback',
      }));
    },
    [],
  );

  // Sync URL ?product=<id> on initial client mount.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const requested = new URLSearchParams(window.location.search).get('product');
    if (requested && modules.some(m => m.id === requested)) {
      setActiveProductId(requested);
    }
  }, [modules]);

  // Automatically fetch latest releases from GitHub when viewing a product.
  useEffect(() => {
    if (!activeModule) return;
    if (syncedInSessionRef.current.has(activeModule.id)) return;
    syncedInSessionRef.current.add(activeModule.id);
    void syncProduct(activeModule, { force: false });
  }, [activeModule, syncProduct]);

  const handleSelectProduct = (productId: string) => {
    setActiveProductId(productId);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('product', productId);
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
  };

  if (!activeModule) return null;

  const activeSnapshot = snapshots[activeModule.id];
  const releases = activeSnapshot?.releases ?? [];
  const syncState = syncStates[activeModule.id] ?? 'snapshot';
  const repoUrl = `https://github.com/${activeModule.repo}`;
  const releasesUrl = `${repoUrl}/releases`;

  const syncStatusLabel =
    syncState === 'syncing'
      ? t('同步中…')
      : syncState === 'live'
        ? t('已从 GitHub 实时同步')
        : syncState === 'fallback' && releases.length > 0
          ? t('未能连接 GitHub，正在展示最近一次快照')
          : t('已加载构建快照');

  return (
    <main id="main-content" className="changelog-main">
      <header className="changelog-hero">
        <div className="changelog-eyebrow">
          <span className="changelog-eyebrow-tag">{t('版本演进')}</span>
          <a
            href={repoUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="changelog-repo-chip"
          >
            <Icon name="gitBranch" size={14} />
            <span>{activeModule.repo}</span>
            <Icon name="diagonal" size={13} />
          </a>
        </div>
        <h1 className="changelog-title">{t('产品更新日志')}</h1>
        <p className="changelog-subtitle">
          {t('按产品自动同步对应 GitHub 仓库的正式发布与版本演进记录。')}
        </p>
      </header>

      <section className="changelog-toolbar" aria-label={t('选择产品')}>
        <div className="changelog-product-tabs" role="tablist" aria-label={t('选择产品')}>
          {modules.map(mod => {
            const modSnapshot = snapshots[mod.id];
            const latestTag = modSnapshot?.releases[0]?.tagName;
            const isSelected = mod.id === activeModule.id;

            return (
              <button
                key={mod.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={`changelog-panel-${mod.id}`}
                id={`changelog-tab-${mod.id}`}
                className={'changelog-product-tab' + (isSelected ? ' is-active' : '')}
                onClick={() => handleSelectProduct(mod.id)}
              >
                <img src={mod.icon} alt="" width={22} height={22} className="changelog-product-icon" />
                <span className="changelog-product-meta">
                  <span className="changelog-product-name">{mod.name}</span>
                  <span className="changelog-product-repo">{mod.repo}</span>
                </span>
                {latestTag && (
                  <span className="changelog-version-chip">{latestTag}</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="changelog-controls">
          <span
            className={'changelog-sync-status is-' + syncState}
            role="status"
            aria-live="polite"
          >
            <span className="changelog-sync-dot" aria-hidden="true" />
            <span>{syncStatusLabel}</span>
          </span>

          <div className="changelog-action-buttons">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="changelog-refresh-btn"
              disabled={syncState === 'syncing'}
              onClick={() => void syncProduct(activeModule, { force: true })}
            >
              <span className={syncState === 'syncing' ? 'changelog-spin' : undefined}>
                <Icon name="refresh" size={14} />
              </span>
              <span>{syncState === 'syncing' ? t('同步中…') : t('刷新日志')}</span>
            </Button>

            <a
              href={releasesUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="changelog-github-link"
            >
              <span>GitHub Releases</span>
              <Icon name="diagonal" size={14} />
            </a>
          </div>
        </div>
      </section>

      <section
        id={`changelog-panel-${activeModule.id}`}
        role="tabpanel"
        aria-labelledby={`changelog-tab-${activeModule.id}`}
        className="changelog-feed"
      >
        {releases.length === 0 ? (
          <div className="changelog-empty">
            <div className="changelog-empty-icon" aria-hidden="true">
              <Icon name="package" size={24} />
            </div>
            <h2>{t('暂无已发布版本')}</h2>
            <p>
              {t('当前仓库尚未检测到公开发布记录，你可以直接前往 GitHub 仓库查看最新提交或稍后重试。')}
            </p>
            <div className="changelog-empty-actions">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void syncProduct(activeModule, { force: true })}
              >
                <Icon name="refresh" size={14} />
                <span>{t('重试同步')}</span>
              </Button>
              <a
                href={releasesUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="changelog-github-link"
              >
                <span>{t('在 GitHub 查看')}</span>
                <Icon name="diagonal" size={14} />
              </a>
            </div>
          </div>
        ) : (
          <ol className="changelog-timeline">
            {releases.map((release, index) => {
              const formattedDate = formatReleaseDate(release.publishedAt, locale);
              const isLatest = index === 0 && !release.prerelease;
              const releaseAnchorId = `${activeModule.id}-${release.tagName}`.replace(/[^A-Za-z0-9_.-]/g, '-');

              return (
                <li key={release.id} id={releaseAnchorId} className="changelog-entry">
                  <aside className="changelog-entry-rail">
                    <div className="changelog-rail-sticky">
                      <div className="changelog-tag-row">
                        <a
                          href={release.htmlUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="changelog-tag-badge"
                        >
                          <Icon name="tag" size={13} />
                          <span>{release.tagName}</span>
                        </a>
                        {isLatest && (
                          <span className="changelog-badge is-latest">{t('最新版本')}</span>
                        )}
                        {release.prerelease && (
                          <span className="changelog-badge is-prerelease">{t('预发布')}</span>
                        )}
                      </div>

                      {formattedDate && (
                        <time
                          dateTime={release.publishedAt}
                          className="changelog-date"
                        >
                          <Icon name="calendar" size={13} />
                          <span>{formattedDate}</span>
                        </time>
                      )}

                      <div className="changelog-rail-meta">
                        <span className="changelog-rail-product">{activeModule.name}</span>
                        {release.authorName && (
                          <span className="changelog-rail-author">@{release.authorName}</span>
                        )}
                      </div>
                    </div>
                  </aside>

                  <article className="changelog-entry-card">
                    <header className="changelog-entry-header">
                      <h2>
                        <a
                          href={release.htmlUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                        >
                          {release.title}
                        </a>
                      </h2>
                    </header>

                    <ReleaseMarkdown content={release.body} />

                    {release.assets.length > 0 && (
                      <div className="changelog-assets">
                        <span className="changelog-assets-label">
                          <Icon name="package" size={14} />
                          <span>{t('发行附件')}</span>
                        </span>
                        <div className="changelog-assets-list">
                          {release.assets.map(asset => (
                            <a
                              key={asset.name}
                              href={asset.downloadUrl}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="changelog-asset-chip"
                            >
                              <span className="changelog-asset-name">{asset.name}</span>
                              {asset.size > 0 && (
                                <span className="changelog-asset-size">
                                  {formatByteSize(asset.size)}
                                </span>
                              )}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    <footer className="changelog-entry-footer">
                      <a
                        href={release.htmlUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="changelog-entry-link"
                      >
                        <span>{t('在 GitHub 查看')}</span>
                        <Icon name="diagonal" size={14} />
                      </a>
                      <Link
                        href={href(`/${activeModule.id}/`)}
                        className="changelog-entry-link"
                      >
                        <span>{t('阅读文档')}</span>
                        <Icon name="arrow" size={14} />
                      </Link>
                    </footer>
                  </article>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </main>
  );
}
