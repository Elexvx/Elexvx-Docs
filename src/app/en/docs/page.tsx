import {
  buildDocsRedirectMetadata,
  renderLocalizedDocsRedirectPage,
} from '@/components/pages/localized-routes';

export const metadata = buildDocsRedirectMetadata('en');

export default function EnDocsRedirectPage() {
  return renderLocalizedDocsRedirectPage('en');
}
