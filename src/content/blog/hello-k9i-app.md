---
title: "k9i.app を公開しました"
emoji: "🐙"
topics: ["Astro", "Cloudflare", "ブログ"]
published: true
date: 2026-12-06
description: "制作物と開発メモをまとめる個人サイト k9i.app を公開しました。記事機能の表示確認サンプルも兼ねた最初の投稿です。"
---

制作物と開発メモをまとめる個人サイト **k9i.app** を公開しました。
この記事は、ブログ記事ページの見た目・各種 Markdown 記法の確認用サンプルも兼ねています。

## このサイトの構成

Astro の静的出力を Cloudflare Workers の静的アセットとして配信しています。
記事は Zenn とほぼ同じ記法で書けるようにしており、公開前の下書き・予約投稿は Cloudflare Access 越しのプレビュー環境だけで確認できる構成です。

:::message
**この記事で確認できる要素**
- 目次（h2 / h3 の自動生成）・トピックタグ・OGP カード
- メッセージボックス（通常 / アラート）と折りたたみ
- コードブロック・インラインコード・引用・表・リンクカード・Mermaid 図
:::

:::message alert
この記事は表示確認用のサンプル記事です。レイアウトや配色の確認に使っています。
:::

## Markdown 記法の表示確認

### コードブロックと引用

シンタックスハイライトはライト・ダークの両テーマに対応しています。

```ts
export function greet(name: string): string {
  return `Hello, ${name}!`;
}

console.log(greet('k9i.app'));
```

> インラインコードは `npm run verify` のように表示され、引用ブロックはこのように左アクセント付きで表示されます。

### 折りたたみと表

:::details 構成のメモを開く
ビルドから配信までのチェックは `npm run verify` ひとつにまとめています。

1. `astro check` による型チェック
2. `vitest run` によるユニットテスト
3. 本番・プレビュー両方のビルドと下書き混入チェック
:::

| 項目 | 技術・構成 | 備考 |
| --- | --- | --- |
| フレームワーク | Astro (Static) | 記事ごとに OGP 画像を自動生成 |
| ホスティング | Cloudflare Workers | 公開用とプレビュー用を分離 |
| 記法 | Zenn 互換 Markdown | リンクカード・Mermaid・デモ埋め込み対応 |

### 図（Mermaid）とリンクカード

```mermaid
flowchart LR
  A["Markdown 記事"] --> B["Astro ビルド"]
  B --> C["公開サイト"]
  B --> D["プレビュー環境"]
```

制作物のリポジトリやパッケージは、URL をそのまま書くだけでリンクカードになります。

https://github.com/K9i-0/sozoro

https://github.com/K9i-0/markdown_kit

## おわりに

これから Flutter・Dart・AI 開発まわりで作ったものや検証メモを書いていきます。
