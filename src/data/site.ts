import type { Locale } from '../lib/i18n';

export const SITE = {
  name: 'K9i',
  title: 'K9i',
  description: 'K9i（Kota Hayashi）の制作物と開発メモ。',
  author: 'K9i',
  locale: 'ja',
} as const;

// The same site with drafts and scheduled posts, for the owner only
// (Cloudflare Access; see wrangler.preview.jsonc).
export const PREVIEW_ORIGIN = 'https://preview.k9i.app';

export const PROFILE_LINKS = [
  { label: 'GitHub', href: 'https://github.com/K9i-0', kind: 'github' },
  { label: 'X', href: 'https://x.com/K9i_apps', kind: 'x' },
  { label: 'Zenn', href: 'https://zenn.dev/k9i', kind: 'zenn' },
] as const;

export interface WorkItem {
  name: Record<Locale, string>;
  tag: string;
  href: string;
  icon: string;
  iconFit: 'cover' | 'padded';
  description: Record<Locale, string>;
}

export const WORKS: readonly WorkItem[] = [
  {
    name: {
      ja: 'Sozoro',
      en: 'Sozoro',
      zh: 'Sozoro',
    },
    tag: 'Flutter App',
    href: 'https://sozoro.k9i.app/',
    icon: '/images/works/sozoro.png',
    iconFit: 'cover',
    description: {
      ja: 'Claude Code / Codex / Antigravity を操作できる Flutter 製クライアント。スマホからデスクトップまで対応。',
      en: 'A Flutter client for driving Claude Code, Codex, and Antigravity across mobile and desktop.',
      zh: '使用 Flutter 构建的客户端，可在手机与桌面端操作 Claude Code、Codex 和 Antigravity。',
    },
  },
  {
    name: {
      ja: 'markdown_kit',
      en: 'markdown_kit',
      zh: 'markdown_kit',
    },
    tag: 'Dart Package',
    href: 'https://pub.dev/packages/markdown_kit',
    icon: '/images/works/pub-dev.svg',
    iconFit: 'padded',
    description: {
      ja: 'ストリーミング表示と範囲選択に強い Flutter 向け Markdown パッケージ。',
      en: 'A Flutter Markdown package built for smooth streaming and reliable text selection.',
      zh: '专为流畅流式渲染与稳定文本选择打造的 Flutter Markdown 渲染包。',
    },
  },
  {
    name: {
      ja: '窓際族物語',
      en: 'Madogiwazoku Monogatari',
      zh: '窗边族物语',
    },
    tag: 'Creative',
    href: 'https://madogiwa.work/',
    icon: '/images/works/madogiwa.jpg',
    iconFit: 'cover',
    description: {
      ja: '漫画・動画・ゲームへ展開している作品の公式サイト。',
      en: 'Official site for a creative project spanning manga, video, and games.',
      zh: '涵盖漫画、视频与游戏的原创作品官方网站。',
    },
  },
] as const;
