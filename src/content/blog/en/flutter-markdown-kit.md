---
title: "Rebuilding a Core Package: An AI-Era Performance Strategy"
emoji: "🐙"
topics: ["Flutter", "Dart", "AI", "markdown", "Performance"]
published: true
date: 2026-12-09
---

## Introduction

Lately, it has become common to see teams rewrite entire Flutter or React Native apps in native code or Rust in pursuit of performance.
AI has made full rewrites much more approachable, yet rewriting a whole app from scratch is still a big bet to take.

As a more pragmatic alternative, this post walks through a case study of **using AI to rebuild just one package at the core of an app**.

In my indie Flutter app Sozoro (formerly CC Pocket), I replaced `flutter_markdown` — which I had relied on for nearly a year — with a custom package called `markdown_kit`, and published it on pub.dev.

![A reply streams into a chat; a selection is dragged across a list, a code block, and a table while scrolling](/images/markdown-kit/demo.gif =300x)

https://pub.dev/packages/markdown_kit

https://github.com/K9i-0/markdown_kit

:::message
**Results up front**
- Took **2 days (~10 active hours)** and **~$233** at standard API token rates
- Streaming rendering is **31.2×** faster than stock `flutter_markdown`, and **6.5×** faster than my already-optimized setup
- Final output: 18,871 lines in `lib/` + 30,134 lines in `test/` (~49,000 lines total / **1,938 tests**)
:::

To be completely candid, I left the internals of extending `RenderParagraph` and building a custom text selection engine almost entirely to AI.
The main reason it still reached publishable quality is that I had **two clear "oracles" (sources of ground truth)** ready from the start.
Looking it up afterward, I realized this is exactly what AI development circles call **Oracle-Driven Development** (abbreviated **ODD** below — not to be confused with Observability-Driven Development).

Rather than diving into low-level implementation details, this post covers four things: the problems we hit, how I ran the build, the benchmarks, and what kinds of packages make good candidates for rebuilding.

### About Sozoro (ex-CC Pocket)

Sozoro is a Flutter client for controlling coding agents like Claude Code, Codex, and Antigravity.
It runs on iOS, Android, macOS, Linux, and Windows — essentially a personal ADE (Agentic Development Environment).

![Sozoro screenshots showing session list, chat, approvals, and diff review](/images/markdown-kit/sozoro.png)

https://github.com/K9i-0/sozoro

It started casually as a personal tool I wanted for myself, but it has since passed **1,000 GitHub stars** with **over 30 external contributors**.
At this point, everyday feel and performance really matter.

The centerpiece of the app is the chat view for talking to coding agents.
That means **streaming Markdown rendering, text selection, and copy behavior** are the app's core UX.

## The Problems We Hit

I did not set out to write my own Markdown engine.
Over nearly a year of building the app, I first pushed `flutter_markdown` as far as I could with external optimizations.

Note that I rarely tell AI "implement it with technique X."
Instead, I describe friction from a user's perspective and let AI investigate root causes and propose fixes.

:::details Optimizations tried on the existing package
- **Opening a chat with long replies froze the UI briefly**:
  `MarkdownBody(selectable: true)` created a separate `SelectableText` for every paragraph, list item, and table cell.
  That spawned ~100 widgets with internal `EditableText` instances and took **180–230 ms** just to open a chat, so I switched every platform to a `SelectionArea` setup.
- **Sluggishness during streaming**:
  To avoid reparsing the entire message on every incoming token, I wrapped it in an external blank-line block-splitting cache.
- **No hover feedback on links**:
  Because `flutter_markdown` had no per-link hover hook, I ended up with a 248-line custom widget that hit-tested under the pointer to draw underlines.
:::

Even after all that, **three bad UX issues** remained that no external wrapper could solve.

### 1. Streaming flicker

Half-written `**bold`, backticks, and incomplete tables briefly flashed as raw characters before jumping into formatted layout, flickering enough to strain your eyes.

**Root cause**: Most Markdown packages assume a finished, static document.
Splitting blocks from the outside can only go so far without staying in lockstep with parser state (unclosed emphasis, code fences, table delimiter rows, and so on).

### 2. Fragile mobile selection

This was the single biggest daily annoyance.

- Long-pressing and dragging to expand a selection kept losing to list scrolling or iOS back-swipe gestures, dropping the selection
- Even after selecting text, scrolling it off-screen or receiving the next streaming chunk wiped it out

**Root cause**: With Flutter's stock `SelectionArea`, handle touch targets easily bleed through to widgets behind them, and `SelectableRegion` clears the selection the moment a gesture is cancelled.
Worse, selection state lives on the RenderObject, so it cannot survive `ListView.builder` virtualization or rebuilds during streaming.

### 3. Broken copy and wrapping

- Copying across multiple blocks dragged along bullet glyphs and code-block header labels while stripping blank lines between paragraphs
- Mixing custom app-specific inline elements — like tappable file paths or color-swatch chips — broke line wrapping and continuous selection

**Root cause**: List markers and code-block chrome were not structurally separated from selectable text.
Custom inline widgets could not stay inside a single paragraph either, falling back to fragmented `Wrap`-based layouts.

By contrast, here is how `markdown_kit` behaves after the switch.
You can select seamlessly from a list through a code block into a table, and choose **Copy as Markdown** directly from the menu.

![Selection spanning a list, a code block, and a table in markdown_kit](/images/markdown-kit/selection.png =300x)

I also evaluated strong existing packages like `flutter_md` and `gpt_markdown`, but none met all of Sozoro's requirements.

In the past, I would have written off building a RenderObject and custom selection engine as a multi-month project out of reach for an indie developer.
With the freedom of a solo project, though, I decided to go all in: **study the design lessons of existing packages and build my own with AI**.

## Approach: ODD & Model Split

When you let AI write both the implementation and the tests, it is all too easy for it to write soft tests that pass on paper without proving real quality.
ODD addresses this by anchoring verification to **external oracles that AI cannot rewrite**, iterating until the implementation converges against them.

```mermaid
flowchart TD
    O1["652 CommonMark spec examples"] -.-> V
    O2["~1 year of production lessons & tests"] -.-> V
    I["AI implements"] --> V{"Verify against oracles"}
    V -- "Mismatch" --> F["AI fixes"]
    F --> V
    V -- "Match" --> H["Human polish on real devices"]
```

I had two oracles on hand:

1. **"AI chat ground truth" built up over a year of shipping an ADE**:
   Concrete expectations for what streaming flicker feels awful, what breaks mobile selection, and what copied output should look like — backed by our existing test suite.
2. **"Specification ground truth" inherent to Markdown**:
   The **652 examples from the CommonMark 0.31.2 spec (`spec.json`)**, combined with test cases inspired by reference packages.

With those two oracles in place, **splitting the work across two models with different strengths** clicked remarkably well.

| | Model | Role |
| --- | --- | --- |
| **0 → 80** | Balanced (`Gemini 4 Neon`) | Problem analysis, requirements, core package scaffolding, migrating all Sozoro screens, polishing the example app. Fast parallel implementation |
| **80 → 100** | Flagship (`Claude Fable 5.2`) | Post-migration hardening, CommonMark spec verification, comprehensive test suite, edge-case hunting, pub.dev release polish |

### Time and API-equivalent cost

Active time excludes breaks longer than 10 minutes. Costs are estimated from session token logs using standard API list prices (actual usage stayed within subscription plans).

| Phase | Active time | API equiv. | Lead model |
| --- | ---: | ---: | --- |
| 1. Analysis, design, core build & full migration | ~1.8 h | ~$57 | Gemini 4 Neon (xhigh) + Swarm parallel |
| 2. Hardening, spec checks & release prep | ~3.5 h | ~$121 | Claude Fable 5.2 |
| 3. LaTeX hooks, editor support & benchmarks | ~2.3 h | ~$36 | Claude Fable 5.2 |
| 4. Example polish, web demo & GIF/screenshots | ~1.0 h | ~$7 | Gemini 4 Neon (high) |
| 5. Mouse polish, CI & pub.dev publish | ~1.4 h | ~$13 | Claude Fable 5.2 |
| **Total** | **~10.0 h** | **~$233** | — |

:::details Per-phase deliverables, token counts, and pricing assumptions
| Phase | Input / Cache read / Output tokens | Key deliverables |
| --- | --- | --- |
| 1 | Input 6.30M / Cache 140.60M / Output 1.12M<br>(~3.6 agent-hours across parallel workers) | AST, GFM parser, `RenderSelectableParagraph`, model-anchored selection, 53-file Sozoro migration |
| 2 | Cache write 3.40M / Read 252.55M / Output 0.92M | 652 CommonMark spec tests, ~1,900 tests, ReDoS & upstream crash guards, RTL & VoiceOver |
| 3 | Cache write 0.70M / Read 73.76M / Output 0.34M | External `flutter_math_fork` hook, source-range mapping & mid-doc reuse for live preview |
| 4 | Input 0.44M / Cache 23.51M / Output 0.12M | 3-tab example app, GitHub Pages web demo, README assets |
| 5 | Cache write 0.66M / Read 14.29M / Output 0.08M | Desktop selection polish, `git subtree split` extraction, CI setup, 1.0.0 release |

Pricing assumptions (per 1M tokens):
Gemini 4 Neon: input $3 / cache read $0.15 / output $15.
Claude Fable 5.2: input $8 / 5-min cache write $10 / cache read $0.20 / output $40.
Individual rows are rounded, so they differ slightly from the total.
With 1-hour TTL cache writes on Claude ($16/M), the total comes to ~$261.
:::

:::message
**The working core and full app migration took ~2 hours and ~$57; the remaining ~70% went into verification and polish.**
When AI slashes the cost of writing code, you can pour your budget into hammering it against oracles to prove it will not break.
:::

### Four decisions I kept

Even with good oracles, hands-off delegation still risks over-engineering or scope drift.
I kept ownership of four calls:

1. **Don't build everything from scratch**:
   Keep Dart's official `package:markdown` as the GFM parsing base, and keep LaTeX typesetting outside the package by plugging in `flutter_math_fork` via builders.
   Focus strictly on the bottlenecks: rendering, selection, and streaming block splits.
2. **Define explicit non-goals**:
   No raw HTML layout. Keep editor text-input controls outside the package. Since this is a brand-new package, drop Flutter versions older than 3.50.
3. **Give the flagship model full autonomy on execution, and only answer direction calls**:
   Micromanaging step-by-step tends to hold flagship models back.
   Right after migration, my entire brief to Claude Fable 5.2 was simply: "This package was just built—test it thoroughly and raise its quality. How you go about it is completely up to you."
4. **Draw clean package boundaries from day one, then test by hand at the end**:
   Separating the package (depending only on `package:flutter/widgets.dart`) from a thin app adapter meant it was ready for pub.dev right away.
   Subtle feel issues that tests miss — like starting a drag selection slightly to the side of a character — were caught and fixed by testing on real phones and desktop.

:::details Note on #3: What Fable checked with me and what it delivered
It wasn't completely unattended — I stepped in at key decision points:
whether to file an upstream bug against `package:markdown`, how to handle MIT + spec fixture licensing, acceptable SDK floor, and how to present the README and demo GIF.

Along the way, it also carried over test coverage ideas from reference packages, landing **1,938 tests** covering all 652 CommonMark spec cases, fuzzing, RTL, and hostile inputs, plus a line-by-line clean-room check against reference packages.
:::

## Benchmarks

All numbers below were measured on the same machine with identical inputs.

![6 KB streaming benchmark: flutter_markdown (selectable: true) 21,085 ms, SelectionArea + flutter_markdown 4,392 ms, markdown_kit 677 ms](/images/markdown-kit/benchmark.png)

:::message
`flutter_markdown` (and its official successor `flutter_markdown_plus`) was built for **finished, static documents**, not token-by-token streaming updates.
On a finished document rendered once, the gap is modest.
The numbers below compare **architectural trade-offs under incremental update workloads like AI chat**.
:::

:::details Benchmark setup
- **Environment**: Flutter 3.50.1 / Dart 3.14, measured under `flutter test` (debug Dart VM) on the same machine after warm-up
- **Reproducible harness**:
  [tool/compare_benchmark/](https://github.com/K9i-0/markdown_kit/tree/main/tool/compare_benchmark)
  (the same numbers are published in the `markdown_kit` README)
- **Setups compared**:
  - `flutter_markdown 0.7.7+1 (selectable: true)` — original stock setup
  - `SelectionArea + flutter_markdown 0.7.7+1` — the optimized setup Sozoro reached earlier
  - `markdown_kit 1.0.0` (`MarkdownSelectionScope + MarkdownView` / `SliverMarkdownView`)
- **Shared parser**: `markdown: 7.3.1` (GFM enabled) across all three
- **Input**: Repeated sections containing headings, paragraphs, bold text, inline code, links, ordered lists, Dart code blocks, tables, and blockquotes (viewport 420×680)

Because these are debug Dart VM measurements, treat them as relative comparisons rather than release-build absolutes.
For reference, in a macOS profile build of `markdown_kit` alone (24 KB, 280-block live editor), the median frame build per keystroke was 8.6 ms, with parsing taking just **0.7 ms**.
:::

### 1. Streaming (6 KB)

Streaming a 6.0 KB reply in 16-character chunks across 383 frames (chart above) dropped total time from 21,085 ms → 4,392 ms → **677 ms**: **31.2×** faster than stock, and **6.5×** faster than `SelectionArea`.

Across those 383 frames, `markdown_kit` built **345 top-level blocks and reused 9,090 (96.3% reuse)**.
Even in the debug VM, the worst single frame stayed at **9.05 ms** — comfortably inside a 60 fps 16.6 ms frame budget.

:::details Full table including p95 and max frame
| Setup | Total | Frame median | Frame p95 | Frame max | Relative |
| --- | ---: | ---: | ---: | ---: | ---: |
| `flutter_markdown (selectable: true)` | 21,085 ms | 50.68 ms | 101.59 ms | 337.33 ms | 1.0× |
| `SelectionArea + flutter_markdown` | 4,392 ms | 11.01 ms | 21.55 ms | 26.79 ms | 4.8× |
| **`markdown_kit` (`isStreaming: true`)** | **677 ms** | **1.47 ms** | **5.87 ms** | **9.05 ms** | **31.2×** (**6.5×** vs `SelectionArea`) |
:::

### 2. Append cost by length

```mermaid
xychart-beta
    title "Per-token append frame time (ms, median)"
    x-axis ["2.2KB", "6.0KB", "12.0KB", "24.0KB"]
    y-axis "Time (ms)" 0 --> 85
    line "SelectionArea + flutter_markdown" [6.90, 17.87, 38.14, 80.18]
    line "markdown_kit" [1.18, 2.11, 3.31, 9.04]
```

As document size grows ~11× from 2.2 KB to 24 KB, setups that reparse and rebuild the whole document scale roughly 11× slower.
Because `markdown_kit` reuses finished blocks and widgets and routes only the active trailing chunk into a dedicated slot, even a 24 KB reply stays at **9.04 ms** (**8.9×** faster than `SelectionArea`, **46.5×** faster than stock).

:::details Table by document size
| Document size | `flutter_markdown (selectable: true)` | `SelectionArea + flutter_markdown` | **`markdown_kit`** | vs `SelectionArea` |
| --- | ---: | ---: | ---: | ---: |
| 2.2 KB (3 sections) | 36.93 ms | 6.90 ms | **1.18 ms** | **5.8×** |
| 6.0 KB (8 sections) | 96.41 ms | 17.87 ms | **2.11 ms** | **8.5×** |
| 12.0 KB (16 sections) | 188.71 ms | 38.14 ms | **3.31 ms** | **11.5×** |
| 24.0 KB (32 sections) | 420.06 ms | 80.18 ms | **9.04 ms** | **8.9×** (**46.5×** vs `selectable`) |
:::

### 3. Cold render & edit (24 KB)

![Live editor in the markdown_kit example: Markdown source on the left, live preview on the right](/images/markdown-kit/editor.png)

| Workload | `flutter_markdown (selectable: true)` | `SelectionArea + flutter_markdown` | **`markdown_kit`** | vs `SelectionArea` |
| --- | ---: | ---: | ---: | ---: |
| Cold render (`MarkdownView`) | 688.92 ms | 95.81 ms | **68.81 ms** | **1.4×** |
| Cold render (`SliverMarkdownView`) | — | 95.81 ms | **15.55 ms** | **6.2×** |
| Mid-doc live edit (per keystroke, median) | — | 102.71 ms | **9.39 ms** | **10.9×** |

`SliverMarkdownView` lazily builds only blocks near the viewport while registering the full document AST with the selection controller.
That yields a **6.2× faster cold render without losing selection or copy across off-screen blocks**.
During mid-document live editing (15 keystrokes), it built **15 blocks and reused 2,880 (99.5% reuse)** — rebuilding only the single block being edited.

## What to Rebuild Yourself

Encouraged by how well this went, I audited every dependency in Sozoro right afterward.
They fell cleanly into **three buckets**.

```mermaid
flowchart TD
    Q1{"Core UX<br>bottleneck?"}
    Q1 -- "Yes" --> A["A. Rebuild as a<br>dedicated package"]
    Q1 -- "No" --> Q2{"Heavy dep for<br>a tiny slice?"}
    Q2 -- "Yes" --> B["B. Replace with thin<br>in-app code"]
    Q2 -- "No" --> C["C. Switch to or delegate<br>to an existing package"]
```

| Bucket | Sozoro examples | Decision criteria |
| --- | --- | --- |
| **A. Dedicated rebuild** | `flutter_markdown` → **`markdown_kit`** | Generic package assumptions clash with core UX, and tailored optimization pays off big |
| **B. Thin in-app replacement**<br>(15 deps removed) | `super_clipboard` / `super_drag_and_drop`, `scroll_to_index`, `extended_image`, `skeletonizer`, `talker_*`, `smooth_page_indicator`, `expandable_page_view`, `uuid`, `google_fonts`, etc. | Writing just **the 10% your app actually uses** wipes out Rust build chains and accumulated workarounds |
| **C. Switch or delegate** | `highlight` + `syntax_highlight` → **`re_highlight`**<br>LaTeX math → **`flutter_math_fork`** via external builder | Areas that don't differentiate your app or require deep domain engines belong to the ecosystem |

Syntax highlighting is a good example: in the AI coding era, users spend more time chatting with agents than reading long walls of code.
Building our own highlighter wasn't worth it, so we consolidated onto `re_highlight`.

Ultimately, **whether ODD works for that problem** is the clearest filter for deciding what to rebuild.

### 4 signs it is a good fit

1. **Clear oracles exist (spec truth or production truth)**:
   Domains with official spec suites like CommonMark — or parsers, formatters, charts, and diff viewers where input/output correctness can be checked mechanically.
2. **Self-contained in Pure Dart / `widgets.dart` (RenderObject & Canvas)**:
   No platform channels or device-specific quirks getting in the way, so widget tests and benchmarks run fast locally.
   Because Flutter owns the rendering layer in Dart, surgical package rebuilds pair unusually well with it.
3. **A generic package's lowest-common-denominator design holds back your core UX**:
   Baking in your domain assumptions ("99% of edits append to the end," "selection handles must never lose to scrolling") unlocks dramatic speed and polish.
4. **Your workarounds are already piling up**:
   Hundreds of lines of glue and hacks around a package are a strong sign that your product oracle is already written down.

### What not to rebuild

1. **OS native APIs, hardware, and device-quirk minefields** (camera, BLE, audio/video playback, in-app purchases, WebView, etc.):
   The real value isn't the code — it's years of bug fixes across countless devices and OS versions.
   The rare exception is something like clipboard image pasting, where you need one tiny API and the existing package drags in heavy build debt.
2. **Cryptography, auth, and security**:
   Passing tests won't save you from a subtle vulnerability.
3. **Client SDKs for fast-moving external specs or protocols**:
   Initial implementation may be cheap now, but chasing upstream spec churn still costs ongoing maintenance.
4. **Peripheral features that don't differentiate your app**:
   You just add maintenance burden with no meaningful upside.

## Conclusion

The old rule against reinventing the wheel held so strongly because **closing the last 20% beyond an existing package's 80% was simply too expensive**.

AI has shifted that break-even point dramatically.
When you have solid oracles — production experience plus spec tests — you don't need to gamble on a full-app rewrite. **Rebuilding just the single package that owns your core experience with AI** can transform both performance and feel.

`markdown_kit` is open-source under the MIT license.
You can try streaming rendering, cross-block selection, and live preview directly in the demo below.

@[demo](https://k9i-0.github.io/markdown_kit/)

https://pub.dev/packages/markdown_kit

https://github.com/K9i-0/markdown_kit

Hope this helps anyone building an AI chat app in Flutter!
