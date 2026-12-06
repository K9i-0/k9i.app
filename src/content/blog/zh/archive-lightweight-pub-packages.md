---
title: "在 AI 时代归档轻量级 pub 包的思考与实践"
emoji: "📦"
topics: ["Flutter", "Dart", "OSS", "AI"]
published: true
date: 2026-12-06
time: "08:45"
description: "对于 AI 几分钟就能写出来的百行级 pub 包，与其引入外部依赖，不如直接在项目中自行实现。本文记录了我梳理个人开源包，并将轻量级包归档、标记为 discontinued 的判断过程。"
---

前几天，我盘点了一遍自己公开发布的 Flutter / Dart pub 包，顺手把其中几个轻量级的包归档了。

契机是 11 月底那次集中清理 Dependabot PR。一口气处理完积压的 43 个 PR 后，哪些包“连我自己都不用了”、哪些包“代码量与维护成本完全不成正比”，一下子变得一目了然。
我当场归档了个人自用的 `k9i_cli`，几天后又系统地梳理了所有公开包的去留。

:::message
**整理结果**
- **百行左右的轻量级包**（`simple_loading_dialog`、`record_iterable_utils`）：归档 GitHub 仓库，并在 pub.dev 上标记为 `discontinued`
- **个人任务脚本集**（`k9i_cli`，unlisted）：归档 GitHub 仓库
- **800 行左右的中型包**（`riverpod_paging_utils`）：继续维护，但在 README 中补充说明“直接复制源码让 AI 按需调整也是很好的选择”
- **数千至数万行的包**（`multi_device_preview`、`markdown_kit`）：保持正常维护
:::

## 为什么放弃轻量级包

出发点其实非常简单：
**在 AI 随手就能写出代码的今天，与其引入一个百来行的轻量级外部包，不如直接在自己的应用里实现。**

**从使用者的角度看**

比如 [`simple_loading_dialog`](https://github.com/K9i-0/simple_loading_dialog)（核心代码 144 行）只是一个在等待 `Future` 完成期间拦截输入的全屏加载弹窗；[`record_iterable_utils`](https://github.com/K9i-0/record_iterable_utils)（核心代码 91 行）则是面向 Dart Record 的 `Iterable` 扩展方法。

这种体量的工具，把需求告诉 AI 编程工具，几分钟就能生成同等实现。
如果硬要引入外部依赖，不仅想微调一点行为时束手束脚，在升级 Flutter 或 Dart 版本时还可能拖慢依赖解析。

**从维护者的角度看**

反过来，即使完全不加新功能，开源包的维护开销也从来不会停歇。

事实上，`simple_loading_dialog` 和 `record_iterable_utils` 从 2024 年起就再没新增过功能，但单看 2026 年 11 月的提交记录，就已经堆了不少纯维护性质的改动：

- 跟进适配 Flutter 3.50 系列版本
- 从 `fvm` 迁移到 `mise`
- 更新 lint 规则配置
- 处理 Dependabot 提交的 GitHub Actions（`setup-dart`、`mise-action` 等）与依赖升级 PR

仅仅为了维护一百来行代码，反复处理这些琐事，实在划不来。
11 月底先一步归档的 [`k9i_cli`](https://github.com/K9i-0/k9i_cli)（核心代码 175 行，pub.dev 上为 unlisted）也是同理——连我自己都早已不用的 Grinder 任务集，实在没理由继续为它更新依赖了。

## 各个包的取舍标准

我将手头的包按核心代码（`lib/` 下的手写 Dart 代码）行数和使用情况列成一张表，逐一做了取舍：

| 包名 | 核心代码行数 | Star / pub Like | 最近发布 | 处理决定 |
| --- | ---: | --- | --- | --- |
| [`record_iterable_utils`](https://pub.dev/packages/record_iterable_utils) | 91 行 | 1 / 2 | 2024-05 | 归档并标记 `discontinued` |
| [`simple_loading_dialog`](https://pub.dev/packages/simple_loading_dialog) | 144 行 | 4 / 6 | 2024-07 | 归档并标记 `discontinued` |
| [`k9i_cli`](https://github.com/K9i-0/k9i_cli) | 175 行 | 3 / 2（unlisted） | 2024-01 | 归档（11/23） |
| [`riverpod_paging_utils`](https://pub.dev/packages/riverpod_paging_utils) | 839 行 | 17 / 14 | 2026-11 | 继续维护（补充复制指引） |
| [`multi_device_preview`](https://pub.dev/packages/multi_device_preview) | 5,349 行 | 3 / 0 | 2026-11 | 继续维护 |
| [`markdown_kit`](https://pub.dev/packages/markdown_kit) | 18,871 行 | 10 / 3 | 2026-12 | 继续维护 |

像 `multi_device_preview` 和 `markdown_kit` 这样数千到数万行规模的包，使用者很难在几分钟内随手重写，而且我自己也在持续使用，自然继续保留维护。

## `riverpod_paging_utils` 的处理

最让我犹豫的是 [`riverpod_paging_utils`](https://github.com/K9i-0/riverpod_paging_utils)。

它的核心代码有 839 行，已经很难简单归类为“百来行自己写就行”。而且它在我的所有包里 Star、Fork 和 pub.dev Like 数都是最高的；决定是否归档它，考量点不再是“够不够轻”，而是“我愿不愿意持续跟进 Riverpod 的大版本升级”。

https://github.com/K9i-0/riverpod_paging_utils

最终我决定继续维护它，并在 README 开头加上了这样一段话：

> This package is small on purpose: about 800 lines of hand-written code. If you would rather not add a dependency, or you need behavior that differs from what is here, copying the source into your app and adapting it is a good choice. The code is MIT licensed, and an AI coding tool can do the adaptation in minutes. The package stays maintained for those who prefer a ready-made dependency.

直接写“不推荐使用”容易让用户误以为项目已废弃或停更，所以我采取的立场是：**如果不想增加依赖或想定制行为，直接复制 MIT 协议的源码交给 AI 几分钟改完也是很好的选择；同时，这个包也会继续维护，方便偏好现成依赖的开发者使用**。

## 归档与下架步骤

为了不给现有用户造成困扰，`simple_loading_dialog` 和 `record_iterable_utils` 均按以下顺序收尾：

1. 在 README 开头注明 `discontinued`，并说明代码基于 MIT 协议，建议直接从 `lib/` 复制源码或让 AI 生成同等实现，推送更新
2. 将 GitHub 仓库设为归档（Archive）状态
3. 在 pub.dev 的 Admin 标签页中勾选 `discontinued`

只归档 GitHub 仓库并不会自动同步 pub.dev 上的状态和 README，因此还必须在 pub.dev 侧补上 `discontinued` 标记。
已经发布的历史版本依然会保留在 pub.dev 上，正在依赖它们的现有项目不会突然无法构建。

## 结语

AI 大幅拉低了写代码的成本，结果就是 **“值得作为外部包公开发布并长期维护的最低门槛”** 也随之抬高了。

小巧的工具代码与其抽成独立包维护，不如直接放在各自项目里，配合 AI 随时按需打磨，既省心又灵活。
今后我会把维护精力集中在 `markdown_kit` 和 `multi_device_preview` 这样真正承载了一定复杂度的包上。
