# k9i.app

K9i の制作物と開発メモのサイト。Astro の静的出力を Cloudflare Workers の静的アセットとして配信する。

## コマンド

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバー。下書きも表示する |
| `npm run build` | 本番ビルド（`dist/`）。下書きは含めない |
| `npm run build:preview` | 下書き込みのビルド（`dist-preview/`）。`preview.k9i.app` 用 |
| `npm run verify` | 型チェック・テスト・両方のビルド・下書き混入チェック・`wrangler deploy --dry-run` |
| `npm run deploy` | ビルドして Cloudflare へ配信（公開サイトとプレビューの両方） |

## 記事

言語ごとに次のように配置する（既定は日本語）。

- 日本語（`ja`）: `src/content/blog/<スラッグ>.md` → `/blog/<スラッグ>/`（トップ `/`、RSS `/rss.xml`）
- 英語（`en`）: `src/content/blog/en/<スラッグ>.md` → `/en/blog/<スラッグ>/`（トップ `/en/`、RSS `/en/rss.xml`）
- 簡体字中国語（`zh-CN`）: `src/content/blog/zh/<スラッグ>.md` → `/zh/blog/<スラッグ>/`（トップ `/zh/`、RSS `/zh/rss.xml`）

翻訳記事も同じスラッグで置くと、ヘッダーの言語切替や `hreflang` が記事単位で対応づけられる（未翻訳の記事は対象言語の `/blog/` にフォールバックする）。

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

本番ビルドに出るのは、`published: true` かつ `date` を過ぎた記事だけ。それ以外はページ・一覧・RSS・サイトマップ・OGP 画像・`hreflang` のどれにも出力されない。`scripts/check-no-drafts.mjs` が全言語の記事を再帰的に走査して `dist/` を検査する。

### 見出しの書き方

記事ページはスクロール中に現在の見出し（`h2` / `h3`）を上部ヘッダーへ固定表示するため、この表示が映えるように見出しを揃える。

- **長さの目安**: iPhone 幅（375px）でも省略されにくい長さに収める（日本語は **全角 20 文字前後以内**、英語は **32〜36 文字前後以内**、簡体字中国語は **18〜20 文字前後以内**）
- **階層**: 基本は `h2` のみ（1 段表示）で構成し、長文や本格的な技術記事だけ `h3` を合わせて 2 段表示にする（翻訳版も同じ見出し階層に揃える）

### 予約投稿

`published: true` にして `date` を未来にすると予約投稿になる。開発サーバーでは「予約」バッジつきで見える。

- 時刻を指定するときは `time: "07:00"` を足す。`date` には日付だけを書く
- `.github/workflows/deploy.yml` が毎時 3 分（日本時間 0 時台は 0・8・15 分にも）本番ビルドとデプロイを行うので、`date` を過ぎた最初の実行で公開される
- GitHub の定期実行は数分以上遅れることがある。時刻ちょうどに出したいときは、その時刻を過ぎてから Actions の「Run workflow」か、手元で `npm run deploy` を実行する
- ワークフローには、リポジトリのシークレット `CLOUDFLARE_API_TOKEN`（Workers の編集権限）と `CLOUDFLARE_ACCOUNT_ID` が必要

## プレビュー（管理者ログイン）

フッターの「管理者ログイン」は `preview.k9i.app` の同じページへ移動する。ここは下書きと予約投稿を含めてビルドした同じサイトで、Cloudflare Access のログインを通った人だけが見られる。上部の帯から公開サイトへ戻る・ログアウトできる。

- 公開サイト（`wrangler.jsonc`、`dist/`）とは別の Worker（`wrangler.preview.jsonc`、`dist-preview/`）。公開サイト側には下書きを一切置かない
- `worker/preview.ts` がすべてのリクエストで Access のトークン（署名・発行元・対象アプリ・期限）を検証する。`TEAM_DOMAIN` と `POLICY_AUD` が未設定なら常に 403 を返すので、Access の設定前や設定を消したあとに公開されることはない
- 手元で下書きを見るだけなら `npm run dev` で足りる

### 初回の設定

1. `npm run deploy` か `main` への push で `k9i-app-preview` を配信する（この時点では 403）
2. Cloudflare ダッシュボードの Zero Trust → Access controls → Applications で Self-hosted のアプリケーションを追加する。ドメインは `preview.k9i.app`（パスは空）、ポリシーは Allow で自分のメールアドレスだけを含める
3. アプリケーションの Edit → Additional settings にある Application Audience (AUD) Tag と、チームドメイン（`https://<チーム名>.cloudflareaccess.com`。ログイン画面の URL に出るもの）を Worker に登録する。シークレットはデプロイし直しても消えない

```sh
npx wrangler secret put TEAM_DOMAIN -c wrangler.preview.jsonc   # https://<チーム名>.cloudflareaccess.com
npx wrangler secret put POLICY_AUD -c wrangler.preview.jsonc    # アプリケーションの AUD タグ
```

確認は `curl -I https://preview.k9i.app/`。Access の設定前は 403、設定後はログイン画面へのリダイレクトになる。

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
- `worker/`: `preview.k9i.app` の Worker。Cloudflare Access のトークン検証
- `scripts/render-icons.mjs`: `public/favicon.svg` から `favicon.ico` と `apple-touch-icon.png` を作る
- `src/lib/i18n.ts`: 多言語（`ja` / `en` / `zh`）のルーティング、UI 文言、言語切替、`hreflang`
- `src/lib/og-image.ts`: 言語別のサイト / 記事 OGP 画像（`/[en|zh/]og.png`、`/[en|zh/]blog/<スラッグ>/og.png`）を生成
- `public/flutter_service_worker.js`: 旧サイト（Flutter Web）のキャッシュを消すためのもの。消さない

## 配信

`main` への push と定期実行で、GitHub Actions が `k9i.app` と `preview.k9i.app` へ配信する（`.github/workflows/deploy.yml`）。手元から出すときは `npm run deploy`。
