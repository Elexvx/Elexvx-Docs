import type { ComponentPropsWithoutRef } from 'react';
import Link from 'next/link';
import type { LoaderConfig, LoaderOutput, Page } from 'fumadocs-core/source';
import { createRelativeLink } from 'fumadocs-ui/mdx';

function normalizeDocHref(href: string): string {
  const match = href.match(/^([^?#]*)(.*)$/);
  if (!match) return href;
  const [, pathname, suffix] = match;
  if (pathname === '/humite' || pathname === '/en/humite') {
    return `${pathname}/${suffix}`;
  }
  return href;
}

function isStaticFileHref(href: string): boolean {
  const clean = href.split(/[?#]/)[0];
  return /\.[a-z0-9]+$/i.test(clean) && !/\.html?$/i.test(clean);
}

export function DocLink(props: ComponentPropsWithoutRef<'a'>) {
  const { href, download, children, ...rest } = props;
  if (download != null && download !== false) {
    return (
      <a href={href} download={download} {...rest}>
        {children}
      </a>
    );
  }
  if (!href || href.startsWith('#')) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  }
  if (
    /^(?:https?:)?\/\//i.test(href) ||
    href.startsWith('mailto:') ||
    href.startsWith('tel:')
  ) {
    return (
      <a href={href} target="_blank" rel="noreferrer" {...rest}>
        {children}
      </a>
    );
  }
  if (isStaticFileHref(href)) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link href={normalizeDocHref(href)} {...rest}>
      {children}
    </Link>
  );
}

function isBareRelativeHref(href: string): boolean {
  return (
    !href.startsWith('/') &&
    !href.startsWith('./') &&
    !href.startsWith('../') &&
    !href.startsWith('#') &&
    !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(href)
  );
}

export function createDocLink<C extends LoaderConfig>(
  source: LoaderOutput<C>,
  page: Page | C['page'],
) {
  const normalizedPage =
    page.locale && page.path.startsWith(`${page.locale}/`)
      ? { ...page, path: page.path.slice(page.locale.length + 1) }
      : page;
  const RelativeLink = createRelativeLink(source, normalizedPage, DocLink);
  return function ResolvedDocLink({
    href,
    download,
    ...props
  }: ComponentPropsWithoutRef<'a'>) {
    if (href && download == null && isBareRelativeHref(href)) {
      return <RelativeLink href={`./${href}`} download={download} {...props} />;
    }
    return <RelativeLink href={href} download={download} {...props} />;
  };
}
