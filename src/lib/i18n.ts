import { isLive } from './schedule';

export const LOCALES = ['ja', 'en', 'zh'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'ja';
export const NON_DEFAULT_LOCALES = ['en', 'zh'] as const;
export type NonDefaultLocale = (typeof NON_DEFAULT_LOCALES)[number];

export interface LocaleMeta {
  code: Locale;
  prefix: string;
  htmlLang: string;
  ogLocale: string;
  hreflang: string;
  rssLang: string;
  label: string;
  shortLabel: string;
}

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  ja: {
    code: 'ja',
    prefix: '',
    htmlLang: 'ja',
    ogLocale: 'ja_JP',
    hreflang: 'ja',
    rssLang: 'ja',
    label: '日本語',
    shortLabel: 'JA',
  },
  en: {
    code: 'en',
    prefix: '/en',
    htmlLang: 'en',
    ogLocale: 'en_US',
    hreflang: 'en',
    rssLang: 'en',
    label: 'English',
    shortLabel: 'EN',
  },
  zh: {
    code: 'zh',
    prefix: '/zh',
    htmlLang: 'zh-CN',
    ogLocale: 'zh_CN',
    hreflang: 'zh-Hans',
    rssLang: 'zh-CN',
    label: '简体中文',
    shortLabel: '中文',
  },
};

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export function localePrefix(locale: Locale): string {
  return LOCALE_META[locale].prefix;
}

export function homePath(locale: Locale): string {
  return locale === DEFAULT_LOCALE ? '/' : `${localePrefix(locale)}/`;
}

export function blogPath(locale: Locale): string {
  return `${localePrefix(locale)}/blog/`;
}

export function articlePath(locale: Locale, slug: string): string {
  return `${localePrefix(locale)}/blog/${slug}/`;
}

export function articleOgPath(locale: Locale, slug: string): string {
  return `${articlePath(locale, slug)}og.png`;
}

export function siteOgPath(locale: Locale): string {
  return `${localePrefix(locale)}/og.png`;
}

export function rssPath(locale: Locale): string {
  return `${localePrefix(locale)}/rss.xml`;
}

export function isBlogPath(pathname: string, locale: Locale): boolean {
  const base = blogPath(locale);
  return pathname === base || pathname.startsWith(base);
}

/**
 * Parses a content collection entry id (e.g. `hello-k9i-app`, `en/hello-k9i-app`,
 * `zh/hello-k9i-app`) into its locale and slug.
 */
export function parsePostId(id: string): { locale: Locale; slug: string } {
  const normalized = id.replace(/^\/+|\/+$/g, '');
  const slash = normalized.indexOf('/');
  if (slash !== -1) {
    const first = normalized.slice(0, slash);
    if (first !== DEFAULT_LOCALE && isLocale(first)) {
      return { locale: first, slug: normalized.slice(slash + 1) };
    }
  }
  return { locale: DEFAULT_LOCALE, slug: normalized };
}

export function postLocaleFromId(id: string): Locale {
  return parsePostId(id).locale;
}

export function postSlugFromId(id: string): string {
  return parsePostId(id).slug;
}

export function postPathFromId(id: string): string {
  const { locale, slug } = parsePostId(id);
  return articlePath(locale, slug);
}

export interface PostLike {
  id: string;
  data: {
    published: boolean;
    date: Date;
  };
}

/**
 * Pure filtering and sorting helper for blog posts.
 * Strictly enforces `includeDrafts || isLive(data.published, data.date)`.
 */
export function filterPosts<T extends PostLike>(
  posts: readonly T[],
  options: { locale?: Locale; includeDrafts?: boolean; now?: Date } = {},
): T[] {
  const { locale, includeDrafts = false, now } = options;
  return posts
    .filter((post) => {
      if (locale && postLocaleFromId(post.id) !== locale) return false;
      return includeDrafts || isLive(post.data.published, post.data.date, now);
    })
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

/**
 * Returns the ordered list of locales that have a visible post for `slug`.
 */
export function availableLocalesForSlug<T extends PostLike>(
  posts: readonly T[],
  slug: string,
  options: { includeDrafts?: boolean; now?: Date } = {},
): Locale[] {
  const found = new Set<Locale>();
  for (const post of filterPosts(posts, options)) {
    const parsed = parsePostId(post.id);
    if (parsed.slug === slug) {
      found.add(parsed.locale);
    }
  }
  return LOCALES.filter((locale) => found.has(locale));
}

export type PageKind = 'home' | 'blog' | 'article' | 'other';

export interface SwitcherOptions {
  currentLocale: Locale;
  pageKind: PageKind;
  slug?: string;
  availableLocales?: readonly Locale[];
}

export interface SwitcherItem {
  locale: Locale;
  href: string;
  label: string;
  shortLabel: string;
  htmlLang: string;
  hreflang: string;
  current: boolean;
}

export function switchLocalePath(
  targetLocale: Locale,
  options: Pick<SwitcherOptions, 'pageKind' | 'slug' | 'availableLocales'>,
): string {
  switch (options.pageKind) {
    case 'home':
      return homePath(targetLocale);
    case 'blog':
      return blogPath(targetLocale);
    case 'article':
      if (options.slug && options.availableLocales?.includes(targetLocale)) {
        return articlePath(targetLocale, options.slug);
      }
      return blogPath(targetLocale);
    case 'other':
      return homePath(targetLocale);
  }
}

export function languageSwitcherItems(options: SwitcherOptions): SwitcherItem[] {
  return LOCALES.map((locale) => {
    const meta = LOCALE_META[locale];
    return {
      locale,
      href: switchLocalePath(locale, options),
      label: meta.label,
      shortLabel: meta.shortLabel,
      htmlLang: meta.htmlLang,
      hreflang: meta.hreflang,
      current: locale === options.currentLocale,
    };
  });
}

export interface AlternateLink {
  hreflang: string;
  path: string;
}

export function alternateLinks(options: SwitcherOptions): AlternateLink[] {
  if (options.pageKind === 'other') return [];

  if (options.pageKind === 'home' || options.pageKind === 'blog') {
    const toPath = options.pageKind === 'home' ? homePath : blogPath;
    return [
      ...LOCALES.map((locale) => ({
        hreflang: LOCALE_META[locale].hreflang,
        path: toPath(locale),
      })),
      { hreflang: 'x-default', path: toPath(DEFAULT_LOCALE) },
    ];
  }

  // Article page: only advertise locales where this slug actually exists.
  if (!options.slug) return [];
  const available = options.availableLocales?.length
    ? LOCALES.filter((locale) => options.availableLocales!.includes(locale))
    : [options.currentLocale];

  const links: AlternateLink[] = available.map((locale) => ({
    hreflang: LOCALE_META[locale].hreflang,
    path: articlePath(locale, options.slug!),
  }));
  const defaultLocale = available.includes(DEFAULT_LOCALE) ? DEFAULT_LOCALE : options.currentLocale;
  links.push({
    hreflang: 'x-default',
    path: articlePath(defaultLocale, options.slug),
  });
  return links;
}

export function alternateOgLocales(options: SwitcherOptions): string[] {
  if (options.pageKind === 'other') return [];
  const candidates: readonly Locale[] =
    options.pageKind === 'article' && options.availableLocales?.length
      ? LOCALES.filter((locale) => options.availableLocales!.includes(locale))
      : LOCALES;
  return candidates
    .filter((locale) => locale !== options.currentLocale)
    .map((locale) => LOCALE_META[locale].ogLocale);
}

export function formatLocaleDate(date: Date, locale: Locale = DEFAULT_LOCALE): string {
  if (locale === 'en') {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'Asia/Tokyo',
    }).format(date);
  }
  if (locale === 'zh') {
    return new Intl.DateTimeFormat('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'Asia/Tokyo',
    }).format(date);
  }
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Tokyo',
  }).format(date);
}

/** Compact YYYY.MM.DD date string (Japan time) for OGP cards across all locales. */
export function formatOgDate(date: Date): string {
  return formatLocaleDate(date, 'ja').replaceAll('/', '.');
}

export interface UiStrings {
  site: {
    description: string;
    rssTitle: string;
    heroHeading: string;
    avatarAlt: string;
  };
  nav: {
    main: string;
    blog: string;
    rss: string;
    language: string;
  };
  readingHeader: {
    h2Title: string;
    h3Title: string;
  };
  preview: {
    notice: string;
    publicSite: string;
    logout: string;
  };
  footer: {
    adminLogin: string;
  };
  home: {
    worksHeading: string;
    recentPostsHeading: string;
    allPostsLink: string;
  };
  blog: {
    title: string;
    metaDescription: string;
    subtitle: string;
    empty: string;
    topicsLabel: string;
  };
  status: {
    draft: string;
    scheduled: string;
  };
  article: {
    updated: (formattedDate: string) => string;
    toc: string;
    shareAria: string;
    shareHeading: string;
    shareX: string;
    postOnX: string;
    copyUrl: string;
    copied: string;
    backToBlog: string;
    embed: {
      youtubePlay: string;
      demoLaunch: string;
      demoNote: string;
      demoOpen: string;
      demoTitle: string;
    };
  };
  notFound: {
    title: string;
    message: string;
    backHome: string;
  };
}

export const UI: Record<Locale, UiStrings> = {
  ja: {
    site: {
      description: 'K9i（Kota Hayashi）の制作物と開発メモ。',
      rssTitle: 'K9i',
      heroHeading: 'K9i a.k.a. たこさん',
      avatarAlt: 'K9i a.k.a. たこさん',
    },
    nav: {
      main: 'メイン',
      blog: 'Blog',
      rss: 'RSS',
      language: '言語切替',
    },
    readingHeader: {
      h2Title: 'この章の先頭へスクロール',
      h3Title: 'この節の先頭へスクロール',
    },
    preview: {
      notice: 'プレビュー: 下書きと予約投稿を表示中',
      publicSite: '公開サイト',
      logout: 'ログアウト',
    },
    footer: {
      adminLogin: '管理者ログイン',
    },
    home: {
      worksHeading: '制作物',
      recentPostsHeading: '最近の記事',
      allPostsLink: 'すべての記事 →',
    },
    blog: {
      title: 'Blog',
      metaDescription: 'K9i の開発メモと技術記事。',
      subtitle: '開発メモと技術記事。',
      empty: 'まだ記事はありません。',
      topicsLabel: 'トピック',
    },
    status: {
      draft: '下書き',
      scheduled: '予約',
    },
    article: {
      updated: (date) => `（更新 ${date}）`,
      toc: '目次',
      shareAria: '記事をシェア',
      shareHeading: 'この記事をシェア',
      shareX: 'X でシェア',
      postOnX: 'ポスト',
      copyUrl: 'URL をコピー',
      copied: 'コピーしました',
      backToBlog: '← すべての記事へ',
      embed: {
        youtubePlay: 'YouTube 動画を再生',
        demoLaunch: 'デモを起動',
        demoNote: 'Flutter Web を読み込みます（数MB）',
        demoOpen: '別タブで開く',
        demoTitle: 'デモ',
      },
    },
    notFound: {
      title: 'ページが見つかりません',
      message: 'URL が変わったか、削除された可能性があります。',
      backHome: '← トップへ戻る',
    },
  },
  en: {
    site: {
      description: 'Projects and dev notes by K9i (Kota Hayashi).',
      rssTitle: 'K9i (English)',
      heroHeading: 'K9i a.k.a. Takosan',
      avatarAlt: 'K9i a.k.a. Takosan',
    },
    nav: {
      main: 'Main',
      blog: 'Blog',
      rss: 'RSS',
      language: 'Language',
    },
    readingHeader: {
      h2Title: 'Scroll to start of section',
      h3Title: 'Scroll to start of subsection',
    },
    preview: {
      notice: 'Preview: showing drafts and scheduled posts',
      publicSite: 'Live site',
      logout: 'Log out',
    },
    footer: {
      adminLogin: 'Admin login',
    },
    home: {
      worksHeading: 'Projects',
      recentPostsHeading: 'Recent Posts',
      allPostsLink: 'All posts →',
    },
    blog: {
      title: 'Blog',
      metaDescription: 'Dev notes and technical articles by K9i.',
      subtitle: 'Dev notes and technical articles.',
      empty: 'No posts yet.',
      topicsLabel: 'Topics',
    },
    status: {
      draft: 'Draft',
      scheduled: 'Scheduled',
    },
    article: {
      updated: (date) => `(Updated ${date})`,
      toc: 'Table of Contents',
      shareAria: 'Share article',
      shareHeading: 'Share this post',
      shareX: 'Share on X',
      postOnX: 'Post',
      copyUrl: 'Copy URL',
      copied: 'Copied',
      backToBlog: '← All posts',
      embed: {
        youtubePlay: 'Play YouTube video',
        demoLaunch: 'Launch Demo',
        demoNote: 'Loads Flutter Web (a few MB)',
        demoOpen: 'Open in new tab',
        demoTitle: 'Demo',
      },
    },
    notFound: {
      title: 'Page Not Found',
      message: 'The URL may have changed or the page may have been removed.',
      backHome: '← Back to home',
    },
  },
  zh: {
    site: {
      description: 'K9i（Kota Hayashi）的作品与开发笔记。',
      rssTitle: 'K9i（简体中文）',
      heroHeading: 'K9i a.k.a. Takosan',
      avatarAlt: 'K9i a.k.a. Takosan',
    },
    nav: {
      main: '主导航',
      blog: '博客',
      rss: 'RSS',
      language: '切换语言',
    },
    readingHeader: {
      h2Title: '滚动至本章开头',
      h3Title: '滚动至本节开头',
    },
    preview: {
      notice: '预览模式：正在显示草稿与定时发布文章',
      publicSite: '公开站点',
      logout: '退出登录',
    },
    footer: {
      adminLogin: '管理员登录',
    },
    home: {
      worksHeading: '作品',
      recentPostsHeading: '最新文章',
      allPostsLink: '查看全部 →',
    },
    blog: {
      title: '博客',
      metaDescription: 'K9i 的开发笔记与技术文章。',
      subtitle: '开发笔记与技术文章。',
      empty: '暂无文章。',
      topicsLabel: '标签',
    },
    status: {
      draft: '草稿',
      scheduled: '定时',
    },
    article: {
      updated: (date) => `（更新于 ${date}）`,
      toc: '目录',
      shareAria: '分享文章',
      shareHeading: '分享这篇文章',
      shareX: '分享到 X',
      postOnX: '发布',
      copyUrl: '复制链接',
      copied: '已复制',
      backToBlog: '← 返回全部文章',
      embed: {
        youtubePlay: '播放 YouTube 视频',
        demoLaunch: '启动演示',
        demoNote: '将加载 Flutter Web（约数 MB）',
        demoOpen: '在新标签页打开',
        demoTitle: '演示',
      },
    },
    notFound: {
      title: '页面未找到',
      message: '链接可能已变更，或页面已被删除。',
      backHome: '← 返回首页',
    },
  },
};

export function ui(locale: Locale): UiStrings {
  return UI[locale];
}
