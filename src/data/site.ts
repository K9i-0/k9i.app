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

export const WORKS = [
  {
    name: 'Sozoro',
    tag: 'Flutter App',
    href: 'https://sozoro.k9i.app/',
    icon: '/images/works/sozoro.png',
    iconFit: 'cover',
    description:
      'Claude Code / Codex / Antigravity を操作できる Flutter 製クライアント。スマホからデスクトップまで対応。',
  },
  {
    name: 'markdown_kit',
    tag: 'Dart Package',
    href: 'https://pub.dev/packages/markdown_kit',
    icon: '/images/works/pub-dev.svg',
    iconFit: 'padded',
    description: 'ストリーミング表示と範囲選択に強い Flutter 向け Markdown パッケージ。',
  },
  {
    name: '窓際族物語',
    tag: 'Creative',
    href: 'https://madogiwa.work/',
    icon: '/images/works/madogiwa.jpg',
    iconFit: 'cover',
    description: '漫画・動画・ゲームへ展開している作品の公式サイト。',
  },
] as const;
