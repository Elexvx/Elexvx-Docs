import {
  buildChangelogMetadata,
  renderLocalizedChangelogPage,
} from '@/components/pages/localized-routes';

export const dynamic = 'force-static';
export const metadata = buildChangelogMetadata('en');

export default async function EnChangelogPage() {
  return renderLocalizedChangelogPage('en');
}
