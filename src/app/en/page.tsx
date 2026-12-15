import {
  buildHomeMetadata,
  renderLocalizedHomePage,
} from '@/components/pages/localized-routes';

export const metadata = buildHomeMetadata('en');

export default function EnHomePage() {
  return renderLocalizedHomePage('en');
}
