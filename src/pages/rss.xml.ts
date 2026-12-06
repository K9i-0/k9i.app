import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { LOCALE_META, ui } from '../lib/i18n';
import { getPosts, postDescription, postPath } from '../lib/posts';

export const GET: APIRoute = async (context) => {
  const posts = await getPosts('ja');
  const t = ui('ja');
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
    customData: `<language>${LOCALE_META.ja.rssLang}</language>`,
  });
};
