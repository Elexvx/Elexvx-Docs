import {
  buildNotFoundMetadata,
  renderLocalizedNotFoundPage,
} from '@/components/pages/localized-routes';

export const metadata = buildNotFoundMetadata('en');

export default function EnNotFound() {
  return renderLocalizedNotFoundPage();
}
