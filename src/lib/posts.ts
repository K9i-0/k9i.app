import { getCollection, type CollectionEntry } from 'astro:content';
import { isLive } from './schedule';

export type Post = CollectionEntry<'blog'>;

// A normal build writes only posts that are live: `published: true` and a
// `date` that has passed. Drafts and posts scheduled for later show up only
// while developing, or when SHOW_DRAFTS=1 is set for a private preview build.
export const showDrafts = import.meta.env.DEV || process.env.SHOW_DRAFTS === '1';

/** The drafts-included build that is served, behind a login, on PREVIEW_ORIGIN. */
export const isPreviewBuild = !import.meta.env.DEV && showDrafts;

export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection(
    'blog',
    ({ data }) => showDrafts || isLive(data.published, data.date),
  );
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

/** Shown next to the title in previews; null for a live post. */
export function postStatus(post: Post): '下書き' | '予約' | null {
  if (!post.data.published) return '下書き';
  return isLive(true, post.data.date) ? null : '予約';
}

export const postPath = (post: Post) => `/blog/${post.id}/`;

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Tokyo',
  }).format(date);
}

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
  post.data.description ?? excerpt(post.body ?? '');
