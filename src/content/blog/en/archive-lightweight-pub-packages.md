---
title: "Archiving Lightweight pub Packages in the AI Era"
emoji: "📦"
topics: ["Flutter", "Dart", "OSS", "AI"]
published: true
date: 2026-12-06
time: "08:45"
description: "When AI can write a 100-line pub package in minutes, implementing it in-app beats taking a dependency. Notes on auditing my packages and retiring the lightweight ones."
---

I recently audited the Flutter and Dart packages I maintain on pub.dev and archived several of the lightweight ones.

The trigger was clearing a backlog of 43 Dependabot PRs at the end of November. Working through them all at once made it obvious which packages I no longer used and which ones cost more to maintain than their code justified.
I archived my personal `k9i_cli` on the spot, then stepped back a few days later to review the rest of my public packages.

:::message
**Audit summary**
- **~100-line lightweight packages** (`simple_loading_dialog`, `record_iterable_utils`): archived on GitHub and marked `discontinued` on pub.dev
- **Personal task collection** (`k9i_cli`, unlisted): archived on GitHub
- **~800-line mid-sized package** (`riverpod_paging_utils`): kept maintained, with a README note suggesting copying and adapting the source with AI as a good option
- **Multi-thousand-line packages** (`multi_device_preview`, `markdown_kit`): kept as-is
:::

## Why Drop Tiny Packages

The starting point was simple:
**now that AI can write code effortlessly, implementing a ~100-line utility in your own app is better than depending on an external package.**

**From a user's perspective**

Take [`simple_loading_dialog`](https://github.com/K9i-0/simple_loading_dialog) (144 lines in `lib/`), a fullscreen loading dialog that blocks input while awaiting a `Future`, or [`record_iterable_utils`](https://github.com/K9i-0/record_iterable_utils) (91 lines in `lib/`), a set of `Iterable` extensions for Dart Records.

At that size, you can describe what you want to an AI coding tool and get an equivalent implementation in minutes.
Taking an external dependency makes small behavior tweaks harder and can get in the way of dependency resolution during Flutter or Dart upgrades.

**From a maintainer's perspective**

Meanwhile, maintenance work never stops even when features do.

Neither `simple_loading_dialog` nor `record_iterable_utils` had received new features since 2024, yet November 2026 alone brought a steady stream of upkeep commits:

- Updating for Flutter 3.50
- Migrating from `fvm` to `mise`
- Updating lint rules
- Dependabot PRs for GitHub Actions (`setup-dart`, `mise-action`, etc.) and dependencies

Triaging all of that just to keep ~100 lines of code alive didn't make sense anymore.
The same went for [`k9i_cli`](https://github.com/K9i-0/k9i_cli) (175 lines, unlisted on pub.dev), which I archived earlier in late November: there was no reason left to keep bumping dependencies on a Grinder task collection I no longer used.

## Drawing the Line

I lined up my packages by hand-written Dart lines in `lib/` and actual usage.

| Package | Lines in `lib/` | Stars / pub Likes | Last published | Decision |
| --- | ---: | --- | --- | --- |
| [`record_iterable_utils`](https://pub.dev/packages/record_iterable_utils) | 91 | 1 / 2 | 2024-05 | Archive & `discontinued` |
| [`simple_loading_dialog`](https://pub.dev/packages/simple_loading_dialog) | 144 | 4 / 6 | 2024-07 | Archive & `discontinued` |
| [`k9i_cli`](https://github.com/K9i-0/k9i_cli) | 175 | 3 / 2 (unlisted) | 2024-01 | Archive (11/23) |
| [`riverpod_paging_utils`](https://pub.dev/packages/riverpod_paging_utils) | 839 | 17 / 14 | 2026-11 | Keep (added copy note) |
| [`multi_device_preview`](https://pub.dev/packages/multi_device_preview) | 5,349 | 3 / 0 | 2026-11 | Keep |
| [`markdown_kit`](https://pub.dev/packages/markdown_kit) | 18,871 | 10 / 3 | 2026-12 | Keep |

Multi-thousand-line packages like `multi_device_preview` and `markdown_kit` aren't something you casually rewrite in a few minutes, and I actively use them myself, so they stay.

## About `riverpod_paging_utils`

The hardest call was [`riverpod_paging_utils`](https://github.com/K9i-0/riverpod_paging_utils).

At 839 lines in `lib/`, it's past the "just write 100 lines yourself" threshold. It also has the most GitHub stars, forks, and pub.dev likes of any package I've published. So whether to archive it wasn't about size — it was about whether I wanted to keep tracking major Riverpod updates.

https://github.com/K9i-0/riverpod_paging_utils

I decided to keep maintaining it, while adding this note to the top of the README:

> This package is small on purpose: about 800 lines of hand-written code. If you would rather not add a dependency, or you need behavior that differs from what is here, copying the source into your app and adapting it is a good choice. The code is MIT licensed, and an AI coding tool can do the adaptation in minutes. The package stays maintained for those who prefer a ready-made dependency.

Saying "don't use this" could mislead users into thinking it's deprecated. Instead, the stance is: **if you want fewer dependencies or custom behavior, copying the MIT source and adapting it with AI in minutes is a great option — and the package remains maintained if you prefer a ready-made dependency.**

## How I Retired Them

To avoid surprising existing users, I retired `simple_loading_dialog` and `record_iterable_utils` in this order:

1. Added a `discontinued` notice at the top of each README, noting that the code is MIT licensed and can be copied from `lib/` or recreated with AI, then pushed
2. Archived the GitHub repositories
3. Marked both packages as `discontinued` from the pub.dev Admin tab

Archiving a GitHub repo doesn't update its status or README on pub.dev, so flipping `discontinued` on pub.dev matters too.
Previously published versions remain hosted on pub.dev, so apps already depending on them won't suddenly fail to build.

## Wrap-up

As AI drives down the cost of writing code, **the bar for what is worth publishing and maintaining as an external package** has moved higher.

Small utilities are easier to live with — and customize — inside each app alongside an AI assistant than extracted into separate packages.
Going forward, I plan to focus maintenance effort on packages that absorb real complexity, like `markdown_kit` and `multi_device_preview`.
