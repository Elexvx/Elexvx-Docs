import { createI18nSearchAPI } from 'fumadocs-core/search/server';
import { i18n } from '@/lib/i18n';
import { humiteSource } from '@/lib/source';

export const dynamic = 'force-static';
export const revalidate = false;

export const { staticGET: GET } = createI18nSearchAPI('advanced', {
  i18n,
  indexes() {
    const pages = humiteSource.getPages();
    return pages.map(page => ({
      id: page.url,
      title: page.data.title ?? page.url,
      description: page.data.description,
      url: page.url,
      locale: page.locale ?? i18n.defaultLanguage,
      structuredData: page.data.structuredData,
    }));
  },
});
