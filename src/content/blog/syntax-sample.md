---
title: "記法サンプル"
emoji: "🧪"
topics: ["sample"]
published: false
date: 2026-12-01
description: "このサイトで使える Markdown 記法の見本。常に下書きのままにして、表示確認に使う。"
---

## 改行と強調

1 行ごとに改行されます。
これは 2 行目です。
**太字**、`インラインコード`、[リンク](https://github.com/K9i-0/markdown_kit) が使えます。
時刻の 12:30 や foo:bar のようなコロンはそのまま表示されます。

## メッセージと折りたたみ

:::message
補足のメッセージです。
2 行目も書けます。
:::

:::message alert
注意のメッセージです。
:::

:::details 折りたたみのタイトル
中身です。

- リストも
- 書けます

```dart
void main() => print('hello');
```
:::

## YouTube

https://www.youtube.com/watch?v=sv6l7ZY-i70

Zenn と同じ書き方でも埋め込めます。

@[youtube](81XlfHfG8N4)

## X の投稿

https://x.com/FlutterDev/status/1790821211834798285

## リンクカード

https://github.com/K9i-0/markdown_kit

https://pub.dev/packages/markdown_kit

## Flutter のデモ

@[demo](https://k9i-0.github.io/markdown_kit/)

## 表

| 構成 | 合計時間 | 1フレーム中央値 | 1フレーム p95 | 1フレーム最大 | 倍率 |
| --- | ---: | ---: | ---: | ---: | ---: |
| `flutter_markdown (selectable: true)` | 21,085 ms | 50.68 ms | 101.59 ms | 337.33 ms | 1.0x |
| 改行を含むセル<br>2 行目 | 677 ms | 1.47 ms | 5.87 ms | 9.05 ms | **31.2x** |

## Mermaid

```mermaid
xychart-beta
    title "1トークン追記の1フレーム時間 (ms・中央値)"
    x-axis ["2.2KB", "6.0KB", "12.0KB", "24.0KB"]
    y-axis "時間 (ms)" 0 --> 85
    line [6.90, 17.87, 38.14, 80.18]
    line [1.18, 2.11, 3.31, 9.04]
```

## 画像の幅指定

![アイコン](/favicon.svg =120x)

> 引用はこのように表示されます。
> 2 行目です。
