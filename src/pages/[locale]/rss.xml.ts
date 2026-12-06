import rss from '@astrojs/rss';
import type { APIRoute, GetStaticPaths } from 'astro';
import { LOCALE_META, NON_DEFAULT_LOCALES, ui, type NonDefaultLocale } from '../../lib/i18n';
import { getPosts, postDescription, postPath } from '../../lib/posts';

export const getStaticPaths: GetStaticPaths = () =>
  NON_DEFAULT_LOCALES.map((locale) => ({ params: { locale } }));

export const GET: APIRoute = async (context) => {
  const locale = context.params.locale as NonDefaultLocale;
  const posts = await getPosts(locale);
  const t = ui(locale);
  return rss({
    title: t.site.rssTitle,
    description: t.site.description,
    site: context.site!,
    items: posts.map((post) => ({
      title: post.data.title,
      description: postDescription(post),
      pubDate: post.data.date,
      link: postPath(post),
      categories: post.data.topics,
    })),
    customData: `<language>${LOCALE_META[locale].rssLang}</language>`,
  });
};
