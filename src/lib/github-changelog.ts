import { getModulesForLocale, type Locale } from './site-contract.mjs';

export interface ChangelogAsset {
  name: string;
  downloadUrl: string;
  size: number;
  downloadCount: number;
}

export interface ChangelogRelease {
  id: string;
  tagName: string;
  title: string;
  body: string;
  publishedAt: string;
  htmlUrl: string;
  prerelease: boolean;
  authorName?: string;
  assets: ChangelogAsset[];
}

export type ChangelogSourceKind =
  | 'github-api'
  | 'github-atom'
  | 'github-raw'
  | 'unavailable';

export interface ProductChangelogSnapshot {
  productId: string;
  productName: string;
  repo: string;
  releases: ChangelogRelease[];
  source: ChangelogSourceKind;
  fetchedAt: string;
  error?: string;
}

interface GitHubApiAsset {
  name?: string;
  browser_download_url?: string;
  size?: number;
  download_count?: number;
}

interface GitHubApiRelease {
  id?: number | string;
  tag_name?: string;
  name?: string;
  body?: string;
  published_at?: string;
  created_at?: string;
  html_url?: string;
  prerelease?: boolean;
  draft?: boolean;
  author?: {
    login?: string;
  };
  assets?: GitHubApiAsset[];
}

const REPO_NAME_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const FETCH_TIMEOUT_MS = 7000;
const MAX_RELEASES = 20;

const buildTimeCache = new Map<string, Promise<Omit<ProductChangelogSnapshot, 'productId' | 'productName'>>>();

export function isValidGitHubRepo(repo: string): boolean {
  return REPO_NAME_RE.test(repo.trim());
}

export function isSafeHttpUrl(raw: string | undefined): raw is string {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number.parseInt(dec, 10)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&amp;/g, '&');
}

function stripHtmlTags(input: string): string {
  return input.replace(/<[^>]+>/g, '');
}

/**
 * Convert GitHub Releases Atom HTML fragments into clean Markdown so server-side
 * Atom fallback and live REST API responses render identically without raw HTML injection.
 */
export function atomHtmlToMarkdown(rawHtml: string): string {
  let text = decodeXmlEntities(rawHtml).replace(/\r\n?/g, '\n');

  text = text.replace(/<pre[^>]*>\s*<code[^>]*>([\s\S]*?)<\/code>\s*<\/pre>/gi, (_, code) => {
    const cleanCode = decodeXmlEntities(stripHtmlTags(code)).trimEnd();
    return `\n\`\`\`\n${cleanCode}\n\`\`\`\n\n`;
  });

  text = text.replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_, level, inner) => {
    const hashes = '#'.repeat(Math.min(6, Math.max(1, Number.parseInt(level, 10))));
    const heading = decodeXmlEntities(stripHtmlTags(inner)).trim();
    return heading ? `\n${hashes} ${heading}\n\n` : '';
  });

  text = text.replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, href, label) => {
    const cleanHref = decodeXmlEntities(href).trim();
    const cleanLabel = decodeXmlEntities(stripHtmlTags(label)).trim();
    if (!isSafeHttpUrl(cleanHref)) return cleanLabel;
    return `[${cleanLabel || cleanHref}](${cleanHref})`;
  });

  text = text.replace(/<(?:strong|b)[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, (_, inner) => {
    const content = stripHtmlTags(inner).trim();
    return content ? `**${content}**` : '';
  });

  text = text.replace(/<(?:em|i)[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, (_, inner) => {
    const content = stripHtmlTags(inner).trim();
    return content ? `*${content}*` : '';
  });

  text = text.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, (_, inner) => {
    const content = decodeXmlEntities(stripHtmlTags(inner)).trim();
    return content ? `\`${content}\`` : '';
  });

  text = text.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, inner) => {
    const lines = decodeXmlEntities(stripHtmlTags(inner))
      .trim()
      .split('\n')
      .map(line => `> ${line.trim()}`);
    return `\n${lines.join('\n')}\n\n`;
  });

  text = text.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_, inner) => {
    const item = decodeXmlEntities(stripHtmlTags(inner))
      .replace(/\s*\n\s*/g, ' ')
      .trim();
    return item ? `- ${item}\n` : '';
  });

  text = text.replace(/<\/(?:ul|ol)>/gi, '\n');
  text = text.replace(/<(?:ul|ol)[^>]*>/gi, '\n');
  text = text.replace(/<br\s*\/?>/gi, '\n');
  text = text.replace(/<\/p>/gi, '\n\n');
  text = text.replace(/<p[^>]*>/gi, '');
  text = text.replace(/<hr\s*\/?>/gi, '\n---\n\n');

  text = decodeXmlEntities(stripHtmlTags(text));
  return text.replace(/\n{3,}/g, '\n\n').trim();
}

function normalizeGitHubApiReleases(items: GitHubApiRelease[], repo: string): ChangelogRelease[] {
  return items
    .filter(item => item && !item.draft)
    .slice(0, MAX_RELEASES)
    .map((item, idx) => {
      const tagName = (item.tag_name || '').trim() || `release-${idx + 1}`;
      const title = (item.name || '').trim() || tagName;
      const publishedAt = (item.published_at || item.created_at || '').trim();
      const htmlUrl = isSafeHttpUrl(item.html_url)
        ? item.html_url
        : `https://github.com/${repo}/releases/tag/${encodeURIComponent(tagName)}`;
      const assets: ChangelogAsset[] = Array.isArray(item.assets)
        ? item.assets
            .filter(asset => asset?.name && isSafeHttpUrl(asset.browser_download_url))
            .map(asset => ({
              name: String(asset.name),
              downloadUrl: String(asset.browser_download_url),
              size: typeof asset.size === 'number' ? asset.size : 0,
              downloadCount: typeof asset.download_count === 'number' ? asset.download_count : 0,
            }))
        : [];

      return {
        id: String(item.id ?? tagName),
        tagName,
        title,
        body: (item.body || '').replace(/\r\n?/g, '\n').trim(),
        publishedAt,
        htmlUrl,
        prerelease: Boolean(item.prerelease),
        ...(item.author?.login ? { authorName: item.author.login } : {}),
        assets,
      };
    });
}

export function parseGitHubReleasesAtom(xml: string, repo: string): ChangelogRelease[] {
  const releases: ChangelogRelease[] = [];
  const entryMatches = xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/gi);

  for (const match of entryMatches) {
    if (releases.length >= MAX_RELEASES) break;
    const entry = match[1];
    const titleRaw = entry.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '';
    const updatedRaw = entry.match(/<updated[^>]*>([\s\S]*?)<\/updated>/i)?.[1] || '';
    const idRaw = entry.match(/<id[^>]*>([\s\S]*?)<\/id>/i)?.[1] || '';
    const authorRaw = entry.match(/<author>[\s\S]*?<name[^>]*>([\s\S]*?)<\/name>[\s\S]*?<\/author>/i)?.[1] || '';
    const linkMatch =
      entry.match(/<link\b[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["'][^>]*>/i) ||
      entry.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*>/i);
    const contentRaw = entry.match(/<content\b[^>]*>([\s\S]*?)<\/content>/i)?.[1] || '';

    const linkHref = linkMatch ? decodeXmlEntities(linkMatch[1]).trim() : '';
    const tagFromLink = linkHref.match(/\/releases\/tag\/([^/?#]+)/)?.[1];
    const tagFromId = idRaw.split('/').pop()?.trim();
    const title = decodeXmlEntities(stripHtmlTags(titleRaw)).trim();
    const tagName = decodeURIComponent(tagFromLink || tagFromId || title || `release-${releases.length + 1}`);
    const htmlUrl = isSafeHttpUrl(linkHref)
      ? linkHref
      : `https://github.com/${repo}/releases/tag/${encodeURIComponent(tagName)}`;

    releases.push({
      id: decodeXmlEntities(idRaw).trim() || tagName,
      tagName,
      title: title || tagName,
      body: atomHtmlToMarkdown(contentRaw),
      publishedAt: decodeXmlEntities(updatedRaw).trim(),
      htmlUrl,
      prerelease: /(?:alpha|beta|rc|preview)/i.test(tagName),
      ...(authorRaw.trim() ? { authorName: decodeXmlEntities(authorRaw).trim() } : {}),
      assets: [],
    });
  }

  return releases;
}

function extractVersionAndDate(headingText: string): {
  tagName: string;
  title: string;
  publishedAt: string;
} {
  const cleaned = headingText
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[\[\]]/g, '')
    .trim();

  const dateMatch = cleaned.match(/(\d{4}-\d{2}-\d{2})/);
  const publishedAt = dateMatch ? `${dateMatch[1]}T00:00:00Z` : '';

  const withoutDate = cleaned
    .replace(/\(\s*\d{4}-\d{2}-\d{2}\s*\)/g, '')
    .replace(/\s*[-–—]\s*\d{4}-\d{2}-\d{2}/g, '')
    .trim();

  const versionToken = withoutDate.match(/^(v?\d+\.\d+\.\d+(?:-[A-Za-z0-9.]+)?)/i)?.[1];
  const tagName = versionToken || withoutDate || 'release';

  return {
    tagName,
    title: withoutDate || tagName,
    publishedAt,
  };
}

export function parseChangelogMarkdown(markdown: string, repo: string): ChangelogRelease[] {
  const normalized = markdown.replace(/\r\n?/g, '\n');
  const lines = normalized.split('\n');
  const sections: Array<{ heading: string; lines: string[] }> = [];
  let current: { heading: string; lines: string[] } | null = null;

  for (const line of lines) {
    const h2 = line.match(/^##\s+(.+)$/);
    if (h2) {
      if (current) sections.push(current);
      current = { heading: h2[1].trim(), lines: [] };
    } else if (current) {
      current.lines.push(line);
    }
  }
  if (current) sections.push(current);

  const releases: ChangelogRelease[] = [];
  for (const section of sections) {
    if (releases.length >= MAX_RELEASES) break;
    if (/^unreleased$/i.test(section.heading.replace(/[\[\]]/g, '').trim())) continue;

    const body = section.lines.join('\n').trim();
    const { tagName, title, publishedAt } = extractVersionAndDate(section.heading);
    const hasSemver = /^v?\d+\.\d+/i.test(tagName);
    const htmlUrl = hasSemver
      ? `https://github.com/${repo}/releases/tag/${encodeURIComponent(tagName)}`
      : `https://github.com/${repo}/blob/HEAD/CHANGELOG.md`;

    releases.push({
      id: `changelog-${tagName}`,
      tagName,
      title,
      body,
      publishedAt,
      htmlUrl,
      prerelease: /(?:alpha|beta|rc|preview)/i.test(tagName),
      assets: [],
    });
  }

  return releases;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = FETCH_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchRepoFromApi(
  repo: string,
  authToken?: string,
): Promise<ChangelogRelease[] | null> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
  };
  if (typeof window === 'undefined') {
    headers['User-Agent'] = 'elexvx-docs-changelog';
    headers['X-GitHub-Api-Version'] = '2022-11-28';
  }
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  try {
    const res = await fetchWithTimeout(
      `https://api.github.com/repos/${repo}/releases?per_page=${MAX_RELEASES}`,
      { headers },
    );
    if (!res.ok) return null;
    const payload = (await res.json()) as unknown;
    if (!Array.isArray(payload)) return null;
    return normalizeGitHubApiReleases(payload as GitHubApiRelease[], repo);
  } catch {
    return null;
  }
}

async function fetchRepoFromAtom(repo: string): Promise<ChangelogRelease[] | null> {
  try {
    const res = await fetchWithTimeout(`https://github.com/${repo}/releases.atom`, {
      headers: {
        Accept: 'application/atom+xml, application/xml, text/xml',
        'User-Agent': 'elexvx-docs-changelog',
      },
    });
    if (!res.ok) return null;
    const xml = await res.text();
    const parsed = parseGitHubReleasesAtom(xml, repo);
    return parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

async function fetchRepoFromRawChangelog(repo: string): Promise<ChangelogRelease[] | null> {
  try {
    const res = await fetchWithTimeout(`https://raw.githubusercontent.com/${repo}/HEAD/CHANGELOG.md`, {
      headers: {
        Accept: 'text/plain, text/markdown',
      },
    });
    if (!res.ok) return null;
    const md = await res.text();
    const parsed = parseChangelogMarkdown(md, repo);
    return parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

async function resolveRepoChangelog(
  repo: string,
  options: { allowAtom: boolean; authToken?: string },
): Promise<Omit<ProductChangelogSnapshot, 'productId' | 'productName'>> {
  const fetchedAt = new Date().toISOString();

  if (!isValidGitHubRepo(repo)) {
    return {
      repo,
      releases: [],
      source: 'unavailable',
      fetchedAt,
      error: 'Invalid GitHub repository identifier.',
    };
  }

  const apiReleases = await fetchRepoFromApi(repo, options.authToken);
  if (apiReleases && apiReleases.length > 0) {
    return {
      repo,
      releases: apiReleases,
      source: 'github-api',
      fetchedAt,
    };
  }

  if (options.allowAtom) {
    const atomReleases = await fetchRepoFromAtom(repo);
    if (atomReleases && atomReleases.length > 0) {
      return {
        repo,
        releases: atomReleases,
        source: 'github-atom',
        fetchedAt,
      };
    }
  }

  const rawReleases = await fetchRepoFromRawChangelog(repo);
  if (rawReleases && rawReleases.length > 0) {
    return {
      repo,
      releases: rawReleases,
      source: 'github-raw',
      fetchedAt,
    };
  }

  if (apiReleases !== null && apiReleases.length === 0) {
    return {
      repo,
      releases: [],
      source: 'github-api',
      fetchedAt,
    };
  }

  return {
    repo,
    releases: [],
    source: 'unavailable',
    fetchedAt,
    error: 'Unable to fetch release notes from GitHub.',
  };
}

/**
 * Fetch changelogs for all configured products at build/server time.
 * Deduplicates concurrent or cross-locale calls within the same build process.
 */
export async function fetchAllProductChangelogs(
  locale: Locale,
): Promise<ProductChangelogSnapshot[]> {
  const modules = getModulesForLocale(locale);
  const authToken =
    typeof process !== 'undefined'
      ? process.env.GITHUB_TOKEN || process.env.GH_TOKEN || undefined
      : undefined;

  return Promise.all(
    modules.map(async mod => {
      let pending = buildTimeCache.get(mod.repo);
      if (!pending) {
        pending = resolveRepoChangelog(mod.repo, {
          allowAtom: true,
          authToken,
        });
        buildTimeCache.set(mod.repo, pending);
      }
      const result = await pending;
      return {
        productId: mod.id,
        productName: mod.name,
        ...result,
      };
    }),
  );
}

/**
 * Live client-side GitHub fetch for a single product repository.
 * Uses CORS-enabled GitHub REST API first, then falls back to raw CHANGELOG.md.
 */
export async function fetchProductChangelogInBrowser(
  productId: string,
  productName: string,
  repo: string,
): Promise<ProductChangelogSnapshot> {
  const result = await resolveRepoChangelog(repo, { allowAtom: false });
  return {
    productId,
    productName,
    ...result,
  };
}
