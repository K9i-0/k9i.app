# k9i.app

K9i の制作物と開発メモのサイト。Astro の静的出力を Cloudflare Workers の静的アセットとして配信する。コマンド・記事の書き方・プレビューの仕組みは [README.md](README.md) を正本とし、ここには重複して書かない。

## 進め方: 確認を挟まず最後までやる（2026-12-06ユーザー指定）

依頼を受けたら、実装・検証・コミット・push までを確認なしで通して行う。途中で「進めてよいですか」「push しますか」と聞かない。

- 判断に迷う点は、妥当な既定を選んで進め、選んだ内容を最終報告に一言添える。AskUserQuestion やプランモードは、既定を選びようがない場合だけ使う
- グローバル設定の「作業を始める際に適切なブランチなのか判断する」は、このリポジトリでは「`main` にいることを確認する」だけを指す。ブランチを切るかどうかは検討しない
- 日常の操作は `.claude/settings.json` の `permissions.allow` で許可済み。それ以外で権限の確認が出た・止められたコマンドは、最終報告に書く。許可リストを自分で広げない（下の「確認を取る」操作まで素通しになるため）

確認を取るのは次の場合だけ。

- `git push --force`、履歴の書き換え、push 済みコミットの取り消し
- シークレットや Cloudflare Access の設定の変更・削除、Worker やドメインの削除
- 依頼されていない記事の公開（`published: true` への変更、`date` の前倒し）
- 依頼の範囲を超えてファイルやデータを消すこと

## Git: トランクベース（2026-12-06ユーザー指定）

- `main` だけで運用する。作業ブランチ・worktree・PR は作らない。ユーザーが明示的に頼んだときだけ作る
- 機能単位でこまめにコミットする。メッセージは英語の Conventional Commits（`feat:` `fix:` `test:` `chore:` `docs:`）
- `git add` はパスを明示する。`git add -A` と `git add .` は使わない
- 検証が通ったら、確認なしで `origin/main` へ push する
- 作業の終わりに `git status --short` を見て、自分が作った・変えたファイルの差分を残さない。追跡するものはコミットして push し、生成物や一時ファイルは `.gitignore` に入れる
- 自分が作っていない差分には触らず、残っていることだけ報告する

## push は本番デプロイになる

`main` への push で `.github/workflows/deploy.yml` が動き、公開サイト（k9i.app）とプレビュー（preview.k9i.app）の両方へ配信される。そのため push の前に必ず検証を通す。

- push 前: `npm run verify`（型チェック・テスト・両方のビルド・下書き混入チェック・`wrangler deploy --dry-run`）
- push 後: `gh run watch` などで Deploy の成功を確認する。失敗したら原因を直して push し直す。成功するまでを作業の範囲とする
- 急ぐときや Actions を待てないときは、手元で `npm run deploy` を実行してよい

## 唯一のハード条件: 下書きを公開サイトに出さない

本番ビルド（`dist/`）に出てよいのは、`published: true` かつ `date` を過ぎた記事だけ。ページ・一覧・RSS・サイトマップ・OGP 画像のどれにも下書きと予約投稿を出さない。

- `scripts/check-no-drafts.mjs` がこの条件の門番。弱める・飛ばす変更をしない
- 記事の出し分けに関わるコード（`src/lib/posts.ts`、`src/lib/schedule.ts`、`src/pages/` 配下の一覧・RSS）を変えたら、下書きが出ないことを確かめるテストを足す
- 公開リポジトリなので、シークレット・メールアドレス・Access のチーム名や AUD タグをコミットしない。`.dev.vars*` と `.env*` は追跡しない

## 検証

変更の種類に応じて、できるところまで自分で確かめてから報告する。

- すべての変更: `npm run verify`
- 見た目・マークアップの変更: `npm run dev` で開発サーバーを立て、その環境で使えるブラウザ操作の手段（`npx playwright-cli`、ブラウザ操作の MCP など）で該当ページを開いてスクリーンショットを撮り、目で確認する。スマホ幅とPC幅の両方を見る。画像は `tmp/shots/` に置く（追跡しない）
- 記法・埋め込みの変更: `src/content/blog/syntax-sample.md` に見本を足し、`test/markdown.test.ts` にテストを足す
- プレビュー用 Worker の変更: `test/access.test.ts` にテストを足す。Access の設定前は 403 を返す挙動を保つ
- 配信後に確認が要るとき: `curl -I https://k9i.app/…` で実際の応答を見る

## 構成

| 場所 | 内容 |
| --- | --- |
| `src/content/blog/` | 記事（Markdown）。URL は `/blog/<スラッグ>/` |
| `src/pages/` `src/layouts/` | ページとレイアウト |
| `src/lib/` | 記事の出し分け（`posts.ts` `schedule.ts`）、OGP 画像 |
| `src/markdown/` | Zenn 互換の記法・埋め込み・リンクカード |
| `worker/` | `preview.k9i.app` 用の Worker（Access のトークン検証） |
| `scripts/` | 下書き混入チェック、アイコンの書き出し |
| `data/link-cards.json` | リンクカードの取得結果。コミットする |
| `wrangler.jsonc` / `wrangler.preview.jsonc` | 公開サイト / プレビューの配信設定 |

Node は `mise.toml` で固定している。`dist/` `dist-preview/` `tmp/` `.playwright-cli/` は生成物で、追跡しない。
