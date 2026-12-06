import type { APIRoute, GetStaticPaths } from 'astro';
import { SITE } from '../../../data/site';
import { renderOgImage } from '../../../lib/og-image';
import { formatOgDate, getPosts, postSlug, type Post } from '../../../lib/posts';

export const getStaticPaths: GetStaticPaths = async () =>
  (await getPosts('ja')).map((post) => ({ params: { slug: postSlug(post) }, props: { post } }));

export const GET: APIRoute = async ({ props }) => {
  const { post } = props as { post: Post };
  const png = await renderOgImage({
    title: post.data.title,
    topics: post.data.topics,
    date: formatOgDate(post.data.date),
    siteName: SITE.name,
    domain: 'k9i.app',
    locale: 'ja',
  });
  return new Response(new Uint8Array(png).buffer, { headers: { 'content-type': 'image/png' } });
};
