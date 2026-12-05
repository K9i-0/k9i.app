import type { APIRoute, GetStaticPaths } from 'astro';
import { SITE } from '../../../data/site';
import { renderOgImage } from '../../../lib/og-image';
import { formatDate, getPosts, type Post } from '../../../lib/posts';

export const getStaticPaths: GetStaticPaths = async () =>
  (await getPosts()).map((post) => ({ params: { slug: post.id }, props: { post } }));

export const GET: APIRoute = async ({ props }) => {
  const { post } = props as { post: Post };
  const png = await renderOgImage({
    title: post.data.title,
    topics: post.data.topics,
    date: formatDate(post.data.date).replaceAll('/', '.'),
    siteName: SITE.name,
    domain: 'k9i.app',
  });
  return new Response(new Uint8Array(png).buffer, { headers: { 'content-type': 'image/png' } });
};
