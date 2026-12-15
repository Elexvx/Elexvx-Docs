import { getAllMarkdownStaticParams, getPageRawMarkdown } from '@/lib/source';

export const dynamic = 'force-static';
export const revalidate = false;

export function generateStaticParams() {
  return getAllMarkdownStaticParams();
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ locale: string; slug: string[] }> },
) {
  const { locale, slug } = await context.params;
  const body = await getPageRawMarkdown(locale, slug);
  if (body === null) {
    return new Response('Not Found', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
  return new Response(body, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
    },
  });
}
