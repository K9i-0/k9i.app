---
title: "AI 時代に軽量な pub パッケージをアーカイブした話"
emoji: "📦"
topics: ["Flutter", "Dart", "OSS", "AI"]
published: true
date: 2026-12-06
time: "08:45"
description: "AI が数分で書ける 100 行前後の pub パッケージは、依存するより自前で実装したほうがいい。そう考えて自作のパッケージを整理し、軽量なものをアーカイブ・discontinued にした判断の記録です。"
---

先日、個人で公開していた Flutter / Dart の pub パッケージを棚卸しして、軽量なものをいくつかアーカイブしました。

きっかけは 11 月末に行った Dependabot PR の一括対応です。未対応だった 43 件の PR をまとめて片づけるなかで、「もう自分で使っていないもの」や「コード量に対して維持の手間が見合っていないもの」がはっきり見えてきました。
その場で個人用の `k9i_cli` をアーカイブし、数日後に公開パッケージ全体の扱いを見直しました。

:::message
**整理の結果**
- **100 行前後の軽量パッケージ**（`simple_loading_dialog`、`record_iterable_utils`）：GitHub をアーカイブし、pub.dev で `discontinued` に設定
- **個人用タスク集**（`k9i_cli`、unlisted）：GitHub をアーカイブ
- **800 行前後の中規模パッケージ**（`riverpod_paging_utils`）：維持は続けつつ、README に「ソースをコピーして AI で調整するのも良い選択肢」と追記
- **数千〜数万行のパッケージ**（`multi_device_preview`、`markdown_kit`）：そのまま維持
:::

## なぜ軽量なパッケージをやめたのか

出発点はシンプルな考えでした。
**AI が簡単にコードを書ける今の時代、100 行前後の軽量なパッケージに依存するより、自分のアプリ側で実装してしまったほうがいい**、というものです。

### 使う側の視点

たとえば [`simple_loading_dialog`](https://github.com/K9i-0/simple_loading_dialog)（本体 144 行）は `Future` の完了を待つ間に入力をブロックするフルスクリーンのローディングダイアログ、[`record_iterable_utils`](https://github.com/K9i-0/record_iterable_utils)（本体 91 行）は Dart の Record を扱う `Iterable` 拡張です。

この規模であれば、AI コーディングツールに要件を伝えれば数分で同等品が書けます。
わざわざ外部パッケージに依存すると、少し挙動を変えたいときに手が届きにくく、Flutter や Dart のアップデート時に依存解決の足かせになることもあります。

### 作る側の視点

一方で、公開している側の維持コストは機能変更がなくても止まりません。

実際、`simple_loading_dialog` と `record_iterable_utils` はどちらも 2024 年から機能追加が止まっていましたが、2026 年 11 月の履歴だけでも次のような保守コミットが積み上がっていました。

- Flutter 3.50 系へのバージョン追従
- `fvm` から `mise` への移行
- lint 設定の更新
- Dependabot による GitHub Actions（`setup-dart`、`mise-action` など）や依存パッケージの更新 PR

100 行前後のコードを維持するためだけに、毎回これらをさばくのは割に合いませんでした。
11 月末に先にアーカイブした [`k9i_cli`](https://github.com/K9i-0/k9i_cli)（本体 175 行・pub.dev では unlisted）も同じで、もう自分でも使っていない Grinder タスク集の依存を更新し続ける理由がなくなっていました。

## パッケージごとの線引き

手元にあったパッケージを、本体（`lib/` の手書き Dart コード）の行数と利用状況で並べて判断しました。

| パッケージ | 本体の行数 | Star / pub Like | 最新の pub 公開 | 判断 |
| --- | ---: | --- | --- | --- |
| [`record_iterable_utils`](https://pub.dev/packages/record_iterable_utils) | 91 行 | 1 / 2 | 2024-05 | アーカイブ & `discontinued` |
| [`simple_loading_dialog`](https://pub.dev/packages/simple_loading_dialog) | 144 行 | 4 / 6 | 2024-07 | アーカイブ & `discontinued` |
| [`k9i_cli`](https://github.com/K9i-0/k9i_cli) | 175 行 | 3 / 2（unlisted） | 2024-01 | アーカイブ（11/23） |
| [`riverpod_paging_utils`](https://pub.dev/packages/riverpod_paging_utils) | 839 行 | 17 / 14 | 2026-11 | 維持（コピー案内を追記） |
| [`multi_device_preview`](https://pub.dev/packages/multi_device_preview) | 5,349 行 | 3 / 0 | 2026-11 | 維持 |
| [`markdown_kit`](https://pub.dev/packages/markdown_kit) | 18,871 行 | 10 / 3 | 2026-12 | 維持 |

`multi_device_preview` や `markdown_kit` のように数千〜数万行あるものは、利用側が気軽に数分で書き直せる規模ではなく、自分でも継続して使っているので残しています。

## `riverpod_paging_utils` は「維持しつつコピーもすすめる」

一番迷ったのが [`riverpod_paging_utils`](https://github.com/K9i-0/riverpod_paging_utils) です。

本体は 839 行あり、「100 行前後だから自前で書けばいい」とは言いにくい規模です。Star・Fork・pub.dev の Like も自作パッケージの中で一番多く、アーカイブするかどうかは「軽量だから」ではなく「Riverpod のメジャー更新に追従し続ける気があるか」という別の判断になります。

https://github.com/K9i-0/riverpod_paging_utils

今回は維持を続けることにしましたが、README の冒頭に次の一文を足しました。

> This package is small on purpose: about 800 lines of hand-written code. If you would rather not add a dependency, or you need behavior that differs from what is here, copying the source into your app and adapting it is a good choice. The code is MIT licensed, and an AI coding tool can do the adaptation in minutes. The package stays maintained for those who prefer a ready-made dependency.

「使わないほうがいい」と書くと利用者が非推奨や終了と誤解してしまうので、**「依存を増やしたくない・挙動を変えたいなら MIT のソースをコピーして AI で数分で調整するのも良い選択肢。そのまま依存として使いたい人向けに維持も続ける」** という立場にしています。

## 閉じるときにやったこと

`simple_loading_dialog` と `record_iterable_utils` は、既存の利用者が困らないように次の順で閉じました。

1. README 冒頭に `discontinued` の旨と、「MIT ライセンスなので `lib/` からコピーするか AI に同等実装を書かせてほしい」旨を追記して push
2. GitHub リポジトリをアーカイブ
3. pub.dev の Admin タブから `discontinued` を設定

GitHub をアーカイブしても pub.dev 側の状態や README は変わらないため、pub.dev 側でも `discontinued` を付けておく必要があります。
公開済みのバージョン自体は pub.dev に残るので、すでに依存しているアプリが急にビルドできなくなることはありません。

## おわりに

AI でコードを書くコストが大きく下がった結果、**「外部パッケージとして公開し、維持し続ける価値がある最低ライン」** が上がったように感じています。

ちょっとしたユーティリティはパッケージとして切り出すより、各アプリの中に置いて AI と一緒に手入れするほうが気楽で、カスタマイズも効きます。
これからは `markdown_kit` や `multi_device_preview` のように、まとまった複雑さを引き受けるパッケージに絞ってメンテナンスしていこうと思います。
