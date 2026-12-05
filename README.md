# k9i.app

K9i の制作物と開発メモのサイト。Astro の静的出力を Cloudflare Workers の静的アセットとして配信する。

## コマンド

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバー。下書きも表示する |
| `npm run build` | 本番ビルド（`dist/`）。下書きは含めない |
| `npm run build:drafts` | 下書き込みのビルド（`tmp/preview/`）。確認用で、配信しない |
| `npm run verify` | 型チェック・テスト・ビルド・下書き混入チェック・`wrangler deploy --dry-run` |
| `npm run deploy` | ビルドして Cloudflare へ配信 |

## 記事

`src/content/blog/<スラッグ>.md` に置く。URL は `/blog/<スラッグ>/`。

```yaml
---
title: "タイトル"
emoji: "🐙"
topics: ["Flutter", "Dart"]
published: false   # true にするまで本番ビルドに出ない
date: 2026-12-09   # 公開日（日本時間）
time: "07:00"      # 任意。公開時刻（日本時間）。省略すると 0:00
updated: 2026-12-10 # 任意
description: "任意。省略すると本文の冒頭を使う"
---
```

本番ビルドに出るのは、`published: true` かつ `date` を過ぎた記事だけ。それ以外はページ・一覧・RSS・サイトマップ・OGP 画像のどれにも出力されない。`scripts/check-no-drafts.mjs` が `dist/` を検査する。

### 予約投稿

`published: true` にして `date` を未来にすると予約投稿になる。開発サーバーでは「予約」バッジつきで見える。

- 時刻を指定するときは `time: "07:00"` を足す。`date` には日付だけを書く
- `.github/workflows/deploy.yml` が毎時 3 分（日本時間 0 時台は 0・8・15 分にも）本番ビルドとデプロイを行うので、`date` を過ぎた最初の実行で公開される
- GitHub の定期実行は数分以上遅れることがある。時刻ちょうどに出したいときは、その時刻を過ぎてから Actions の「Run workflow」か、手元で `npm run deploy` を実行する
- ワークフローには、リポジトリのシークレット `CLOUDFLARE_API_TOKEN`（Workers の編集権限）と `CLOUDFLARE_ACCOUNT_ID` が必要

## 記法

Zenn と同じ書き方ができる。見本は `src/content/blog/syntax-sample.md`（常に下書き）。

- 改行はそのまま改行になる
- `:::message` / `:::message alert` / `:::details タイトル`
- URL だけの段落は埋め込みになる
  - YouTube: クリックで再生
  - X の投稿
  - それ以外: リンクカード
- `@[youtube](動画ID)` / `@[tweet](URL)` / `@[card](URL)`
- `@[demo](URL)`: Flutter Web などのデモを iframe で埋め込む。クリックするまで読み込まない。自前のデモは `public/demos/<名前>/` にビルド結果を置き、`@[demo](/demos/<名前>/)` と書く
- ` ```mermaid ` のコードブロックは図になる
- `![alt](/images/a.png =250x)` で画像の幅を指定できる。画像は `public/images/` に置く

リンクカードの情報はビルド時に取得して `data/link-cards.json` に保存し、コミットする。取り直すときは該当の項目を消す。取得に失敗しても URL だけのカードになり、ビルドは止まらない。

## 構成

- `astro.config.mjs`: Markdown の処理順
- `src/markdown/`: Zenn 記法の変換、埋め込み、表の横スクロール
- `src/scripts/article.ts`: 埋め込みと Mermaid のブラウザ側処理
- `src/lib/og-image.ts`: 記事タイトルから OGP 画像（`/blog/<スラッグ>/og.png`）を生成
- `public/flutter_service_worker.js`: 旧サイト（Flutter Web）のキャッシュを消すためのもの。消さない

## 配信

`wrangler.jsonc` の `routes` はコメントアウトしてある。`k9i.app` は旧ポートフォリオの配信先を向いているので、切り替えるときは既存の DNS レコードを外してから `routes` を有効にして `npm run deploy` する。
