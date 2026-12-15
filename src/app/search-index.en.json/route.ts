import { getLocaleSearchRecords } from '@/lib/source';

export const dynamic = 'force-static';
export const revalidate = false;

export function GET() {
  return Response.json(getLocaleSearchRecords('en'));
}
