import { describe, expect, it } from 'vitest';
import {
  LOCALES,
  LOCALE_META,
  UI,
  alternateLinks,
  alternateOgLocales,
  articleOgPath,
  articlePath,
  availableLocalesForSlug,
  blogPath,
  filterPosts,
  formatLocaleDate,
  formatOgDate,
  homePath,
  isBlogPath,
  isLocale,
  languageSwitcherItems,
  parsePostId,
  postLocaleFromId,
  postPathFromId,
  postSlugFromId,
  rssPath,
  siteOgPath,
  switchLocalePath,
} from '../src/lib/i18n';
import { toPublishTime } from '../src/lib/schedule';

describe('locale metadata and URL helpers', () => {
  it('validates supported locale codes', () => {
    expect(isLocale('ja')).toBe(true);
    expect(isLocale('en')).toBe(true);
    expect(isLocale('zh')).toBe(true);
    expect(isLocale('fr')).toBe(false);
    expect(isLocale('')).toBe(false);
  });

  it('exposes expected HTML lang, og:locale, hreflang, and labels', () => {
    expect(LOCALE_META.ja).toMatchObject({
      htmlLang: 'ja',
      ogLocale: 'ja_JP',
      hreflang: 'ja',
      label: '日本語',
    });
    expect(LOCALE_META.en).toMatchObject({
      htmlLang: 'en',
      ogLocale: 'en_US',
      hreflang: 'en',
      label: 'English',
    });
    expect(LOCALE_META.zh).toMatchObject({
      htmlLang: 'zh-CN',
      ogLocale: 'zh_CN',
      hreflang: 'zh-Hans',
      label: '简体中文',
    });
  });

  it('builds canonical paths per locale', () => {
    expect(homePath('ja')).toBe('/');
    expect(homePath('en')).toBe('/en/');
    expect(homePath('zh')).toBe('/zh/');

    expect(blogPath('ja')).toBe('/blog/');
    expect(blogPath('en')).toBe('/en/blog/');
    expect(blogPath('zh')).toBe('/zh/blog/');

    expect(articlePath('ja', 'hello')).toBe('/blog/hello/');
    expect(articlePath('en', 'hello')).toBe('/en/blog/hello/');
    expect(articlePath('zh', 'hello')).toBe('/zh/blog/hello/');

    expect(articleOgPath('ja', 'hello')).toBe('/blog/hello/og.png');
    expect(articleOgPath('en', 'hello')).toBe('/en/blog/hello/og.png');
    expect(articleOgPath('zh', 'hello')).toBe('/zh/blog/hello/og.png');

    expect(siteOgPath('ja')).toBe('/og.png');
    expect(siteOgPath('en')).toBe('/en/og.png');
    expect(siteOgPath('zh')).toBe('/zh/og.png');

    expect(rssPath('ja')).toBe('/rss.xml');
    expect(rssPath('en')).toBe('/en/rss.xml');
    expect(rssPath('zh')).toBe('/zh/rss.xml');
  });

  it('detects active blog paths per locale without cross-matching', () => {
    expect(isBlogPath('/blog/', 'ja')).toBe(true);
    expect(isBlogPath('/blog/hello/', 'ja')).toBe(true);
    expect(isBlogPath('/en/blog/', 'ja')).toBe(false);
    expect(isBlogPath('/en/blog/hello/', 'en')).toBe(true);
    expect(isBlogPath('/zh/blog/', 'zh')).toBe(true);
    expect(isBlogPath('/zh/', 'zh')).toBe(false);
  });
});

describe('post id parsing', () => {
  it('derives locale, slug, and URL path from content entry ids', () => {
    expect(parsePostId('hello-k9i-app')).toEqual({ locale: 'ja', slug: 'hello-k9i-app' });
    expect(parsePostId('en/hello-k9i-app')).toEqual({ locale: 'en', slug: 'hello-k9i-app' });
    expect(parsePostId('zh/hello-k9i-app')).toEqual({ locale: 'zh', slug: 'hello-k9i-app' });

    expect(postLocaleFromId('flutter-markdown-kit')).toBe('ja');
    expect(postLocaleFromId('en/flutter-markdown-kit')).toBe('en');
    expect(postLocaleFromId('zh/flutter-markdown-kit')).toBe('zh');

    expect(postSlugFromId('zh/flutter-markdown-kit')).toBe('flutter-markdown-kit');
    expect(postPathFromId('flutter-markdown-kit')).toBe('/blog/flutter-markdown-kit/');
    expect(postPathFromId('en/flutter-markdown-kit')).toBe('/en/blog/flutter-markdown-kit/');
    expect(postPathFromId('zh/flutter-markdown-kit')).toBe('/zh/blog/flutter-markdown-kit/');
  });
});

describe('language switcher and alternate SEO links', () => {
  it('maps home and blog pages across all locales', () => {
    expect(switchLocalePath('en', { pageKind: 'home' })).toBe('/en/');
    expect(switchLocalePath('zh', { pageKind: 'blog' })).toBe('/zh/blog/');
    expect(switchLocalePath('ja', { pageKind: 'other' })).toBe('/');

    const items = languageSwitcherItems({ currentLocale: 'en', pageKind: 'home' });
    expect(items.map((item) => [item.locale, item.href, item.current])).toEqual([
      ['ja', '/', false],
      ['en', '/en/', true],
      ['zh', '/zh/', false],
    ]);
  });

  it('links directly to matching article slug when translated, and falls back to /blog/ otherwise', () => {
    const partial = {
      currentLocale: 'ja' as const,
      pageKind: 'article' as const,
      slug: 'hello-k9i-app',
      availableLocales: ['ja', 'en'] as const,
    };

    expect(switchLocalePath('ja', partial)).toBe('/blog/hello-k9i-app/');
    expect(switchLocalePath('en', partial)).toBe('/en/blog/hello-k9i-app/');
    expect(switchLocalePath('zh', partial)).toBe('/zh/blog/');

    expect(alternateLinks(partial)).toEqual([
      { hreflang: 'ja', path: '/blog/hello-k9i-app/' },
      { hreflang: 'en', path: '/en/blog/hello-k9i-app/' },
      { hreflang: 'x-default', path: '/blog/hello-k9i-app/' },
    ]);

    expect(alternateOgLocales(partial)).toEqual(['en_US']);
  });

  it('advertises all 3 locales plus x-default on home and blog pages', () => {
    expect(alternateLinks({ currentLocale: 'zh', pageKind: 'blog' })).toEqual([
      { hreflang: 'ja', path: '/blog/' },
      { hreflang: 'en', path: '/en/blog/' },
      { hreflang: 'zh-Hans', path: '/zh/blog/' },
      { hreflang: 'x-default', path: '/blog/' },
    ]);
    expect(alternateOgLocales({ currentLocale: 'zh', pageKind: 'blog' })).toEqual([
      'ja_JP',
      'en_US',
    ]);
    expect(alternateLinks({ currentLocale: 'ja', pageKind: 'other' })).toEqual([]);
  });
});

describe('draft and scheduled post filtering per locale', () => {
  const now = new Date('2026-12-06T12:00:00+09:00');
  const liveDate = toPublishTime(new Date('2026-12-05'));
  const olderLiveDate = toPublishTime(new Date('2026-12-01'));
  const futureDate = toPublishTime(new Date('2026-12-09'));

  const fixtures = [
    { id: 'hello-k9i-app', data: { published: true, date: olderLiveDate } },
    { id: 'en/hello-k9i-app', data: { published: true, date: olderLiveDate } },
    { id: 'zh/hello-k9i-app', data: { published: true, date: olderLiveDate } },
    { id: 'github-actions-cost', data: { published: true, date: liveDate } },
    { id: 'en/github-actions-cost', data: { published: false, date: liveDate } },
    { id: 'flutter-markdown-kit', data: { published: true, date: futureDate } },
    { id: 'en/flutter-markdown-kit', data: { published: true, date: futureDate } },
    { id: 'zh/flutter-markdown-kit', data: { published: true, date: futureDate } },
    { id: 'syntax-sample', data: { published: false, date: olderLiveDate } },
    { id: 'zh/draft-only', data: { published: false, date: olderLiveDate } },
  ];

  it('excludes drafts and future scheduled posts across every locale in production mode', () => {
    expect(
      filterPosts(fixtures, { locale: 'ja', includeDrafts: false, now }).map((p) => p.id),
    ).toEqual(['github-actions-cost', 'hello-k9i-app']);

    expect(
      filterPosts(fixtures, { locale: 'en', includeDrafts: false, now }).map((p) => p.id),
    ).toEqual(['en/hello-k9i-app']);

    expect(
      filterPosts(fixtures, { locale: 'zh', includeDrafts: false, now }).map((p) => p.id),
    ).toEqual(['zh/hello-k9i-app']);
  });

  it('includes drafts and scheduled posts in preview mode while keeping locale isolation', () => {
    expect(
      filterPosts(fixtures, { locale: 'en', includeDrafts: true, now }).map((p) => p.id),
    ).toEqual(['en/flutter-markdown-kit', 'en/github-actions-cost', 'en/hello-k9i-app']);

    expect(
      filterPosts(fixtures, { locale: 'zh', includeDrafts: true, now }).map((p) => p.id),
    ).toEqual(['zh/flutter-markdown-kit', 'zh/hello-k9i-app', 'zh/draft-only']);
  });

  it('never leaks draft or scheduled translations into availableLocalesForSlug', () => {
    expect(availableLocalesForSlug(fixtures, 'hello-k9i-app', { includeDrafts: false, now })).toEqual(
      ['ja', 'en', 'zh'],
    );
    // en/github-actions-cost is unpublished, so only ja should be advertised in production.
    expect(
      availableLocalesForSlug(fixtures, 'github-actions-cost', { includeDrafts: false, now }),
    ).toEqual(['ja']);
    expect(
      availableLocalesForSlug(fixtures, 'github-actions-cost', { includeDrafts: true, now }),
    ).toEqual(['ja', 'en']);
    // Scheduled post has no live locales before its publish date.
    expect(
      availableLocalesForSlug(fixtures, 'flutter-markdown-kit', { includeDrafts: false, now }),
    ).toEqual([]);
    expect(
      availableLocalesForSlug(fixtures, 'flutter-markdown-kit', { includeDrafts: true, now }),
    ).toEqual(['ja', 'en', 'zh']);
  });
});

describe('date formatting and UI dictionaries', () => {
  const date = toPublishTime(new Date('2026-12-09'));

  it('formats dates naturally per locale in Asia/Tokyo timezone', () => {
    expect(formatLocaleDate(date, 'ja')).toBe('2026/12/09');
    expect(formatLocaleDate(date, 'en')).toBe('Dec 9, 2026');
    expect(formatLocaleDate(date, 'zh')).toBe('2026年12月9日');
    expect(formatOgDate(date)).toBe('2026.12.09');
  });

  it('provides non-empty UI strings for every supported locale', () => {
    for (const locale of LOCALES) {
      expect(UI[locale].site.description.length).toBeGreaterThan(0);
      expect(UI[locale].article.toc.length).toBeGreaterThan(0);
      expect(UI[locale].article.updated('2026/12/10')).toContain('2026/12/10');
    }
  });
});
