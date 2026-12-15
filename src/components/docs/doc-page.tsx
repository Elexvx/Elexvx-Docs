import { notFound } from 'next/navigation';
import type { ComponentPropsWithoutRef } from 'react';
import { Lightbox } from 'fumadocs-ui/components/image-zoom';
import { InlineTOC } from 'fumadocs-ui/components/inline-toc';
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
  PageLastUpdate,
} from 'fumadocs-ui/layouts/docs/page';
import { getMDXComponents } from '../../../mdx-components';
import { stripLocalePrefix, type Locale } from '@/lib/i18n';
import { createDocLink } from '@/lib/mdx-links';
import { buildBreadcrumbJsonLd, buildTechArticleJsonLd } from '@/lib/seo';
import {
  getCatalogPages,
  getModules,
  humiteSource,
  wideReferenceRoutes,
} from '@/lib/source';
import { CopyPage } from './copy-page';
import { DocPageFooter } from './doc-page-footer';
import { PageFeedback } from './page-feedback';

export function renderHumiteDocPage(locale: Locale, slug?: string[]) {
  const page = humiteSource.getPage(slug, locale);
  if (!page) notFound();

  const targetSlug = !slug || slug.length === 0 ? 'index' : slug.join('/');
  const current = getCatalogPages(locale).find(
    item => item.section === 'humite' && item.slug === targetSlug,
  );
  if (!current) notFound();

  const moduleInfo = getModules(locale).find(item => item.id === 'humite');
  const Body = page.data.body;
  const toc = page.data.toc ?? [];
  const jsonLd = buildBreadcrumbJsonLd(current, locale, moduleInfo);
  const articleJsonLd = buildTechArticleJsonLd(current, locale, moduleInfo);
  const wideReference =
    current.reference ||
    wideReferenceRoutes.has(stripLocalePrefix(current.route));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <DocsPage
        toc={toc}
        full={Boolean(page.data.full)}
        breadcrumb={{ enabled: true }}
        footer={{ enabled: true }}
        slots={{
          footer: DocPageFooter,
        }}
        tableOfContent={{
          enabled: !page.data.full,
          style: 'clerk',
          footer: (
            <div className="mt-4 pt-3 border-t border-fd-border">
              <CopyPage markdownUrl={current.markdownUrl} />
            </div>
          ),
        }}
        tableOfContentPopover={{
          enabled: !page.data.full && toc.length > 0,
          style: 'clerk',
          header: (
            <div className="py-2 border-b border-fd-border">
              <CopyPage markdownUrl={current.markdownUrl} />
            </div>
          ),
        }}
      >
        <DocsTitle className="doc-page-title">{page.data.title}</DocsTitle>
        {page.data.description ? (
          <DocsDescription className="doc-page-description">
            {page.data.description}
          </DocsDescription>
        ) : null}
        <DocsBody
          id="main-content"
          className={'doc-article' + (wideReference ? ' doc-wide-reference' : '')}
        >
          <Lightbox>
            <Body
              components={getMDXComponents({
                a: createDocLink(humiteSource, page),
                InlineTOC: (
                  props: Partial<ComponentPropsWithoutRef<typeof InlineTOC>>,
                ) => <InlineTOC items={props.items ?? toc} {...props} />,
              })}
            />
          </Lightbox>
        </DocsBody>
        <PageFeedback />
        {page.data.lastModified ? (
          <PageLastUpdate date={page.data.lastModified} className="m-0" />
        ) : null}
      </DocsPage>
    </>
  );
}
