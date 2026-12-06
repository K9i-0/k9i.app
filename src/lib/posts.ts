import { getCollection, type CollectionEntry } from 'astro:content';
import {
  DEFAULT_LOCALE,
  availableLocalesForSlug,
  filterPosts,
  formatLocaleDate,
  formatOgDate,
  postLocaleFromId,
  postPathFromId,
  postSlugFromId,
  ui,
  type Locale,
} from './i18n';
import { isLive } from './schedule';

export type Post = CollectionEntry<'blog'>;

// A normal build writes only posts that are live: `published: true` and a
// `date` that has passed. Drafts and posts scheduled for later show up only
// while developing, or when SHOW_DRAFTS=1 is set for a private preview build.
export const showDrafts = import.meta.env.DEV || process.env.SHOW_DRAFTS === '1';

/** The drafts-included build that is served, behind a login, on PREVIEW_ORIGIN. */
export const isPreviewBuild = !import.meta.env.DEV && showDrafts;

export const postLocale = (post: Pick<Post, 'id'>): Locale => postLocaleFromId(post.id);

export const postSlug = (post: Pick<Post, 'id'>): string => postSlugFromId(post.id);

export const postPath = (post: Pick<Post, 'id'>): string => postPathFromId(post.id);

export async function getAllVisiblePosts(): Promise<Post[]> {
  const posts = await getCollection(
    'blog',
    ({ data }) => showDrafts || isLive(data.published, data.date),
  );
  return filterPosts(posts, { includeDrafts: showDrafts });
}

export async function getPosts(locale: Locale = DEFAULT_LOCALE): Promise<Post[]> {
  const posts = await getCollection(
    'blog',
    (entry) =>
      postLocale(entry) === locale && (showDrafts || isLive(entry.data.published, entry.data.date)),
  );
  return filterPosts(posts, { locale, includeDrafts: showDrafts });
}

export async function getAvailableLocales(slug: string): Promise<Locale[]> {
  const posts = await getAllVisiblePosts();
  return availableLocalesForSlug(posts, slug, { includeDrafts: showDrafts });
}

/** Shown next to the title in previews; null for a live post. */
export function postStatus(post: Post, locale: Locale = postLocale(post)): string | null {
  const labels = ui(locale).status;
  if (!post.data.published) return labels.draft;
  return isLive(true, post.data.date) ? null : labels.scheduled;
}

export function formatDate(date: Date, locale: Locale = DEFAULT_LOCALE): string {
  return formatLocaleDate(date, locale);
}

export { formatOgDate };

// Plain-text summary for meta tags and lists when a post has no description.
export function excerpt(markdown: string, length = 110): string {
  const text = markdown
    .replace(/^(`{3,}|~{3,})[\s\S]*?^\1.*$/gm, '')
    .replace(/^\s*(#{1,6}\s.*|:{3,}.*|@\[.*|https?:\/\/\S+|\|.*|>.*)$/gm, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > length ? `${text.slice(0, length)}…` : text;
}

export const postDescription = (post: Post) =>
  post.data.description ?? excerpt(post.body ?? '', postLocale(post) === 'en' ? 160 : 110);
