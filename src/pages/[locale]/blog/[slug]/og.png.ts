import type { APIRoute, GetStaticPaths } from 'astro';
import { SITE } from '../../../../data/site';
import { NON_DEFAULT_LOCALES, type NonDefaultLocale } from '../../../../lib/i18n';
import { renderOgImage } from '../../../../lib/og-image';
import { formatOgDate, getAllVisiblePosts, postLocale, postSlug, type Post } from '../../../../lib/posts';

export const getStaticPaths: GetStaticPaths = async () => {
  const allPosts = await getAllVisiblePosts();
  return allPosts
    .filter((post) => (NON_DEFAULT_LOCALES as readonly string[]).includes(postLocale(post)))
    .map((post) => ({
      params: { locale: postLocale(post) as NonDefaultLocale, slug: postSlug(post) },
      props: { post },
    }));
};

export const GET: APIRoute = async ({ props }) => {
  const { post } = props as { post: Post };
  const locale = postLocale(post);
  const png = await renderOgImage({
    title: post.data.title,
    topics: post.data.topics,
    date: formatOgDate(post.data.date),
    siteName: SITE.name,
    domain: 'k9i.app',
    locale,
  });
  return new Response(new Uint8Array(png).buffer, { headers: { 'content-type': 'image/png' } });
};
