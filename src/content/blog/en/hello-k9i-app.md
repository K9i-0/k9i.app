---
title: "Launching k9i.app"
emoji: "🐙"
topics: ["Astro", "Cloudflare", "Blog"]
published: true
date: 2026-12-06
description: "I launched k9i.app, a personal site for my projects and engineering notes. This first post also serves as a visual check for the blog's Markdown features."
---

I launched **k9i.app**, a personal site for my projects and engineering notes.
This post also doubles as a sample to verify the blog layout and Markdown rendering.

## Site Architecture

Static output from Astro is served via Cloudflare Workers static assets.
Posts use Zenn-compatible Markdown syntax, while drafts and scheduled posts stay gated behind Cloudflare Access in a separate preview environment.

:::message
**Elements checked in this post**
- Table of contents (auto-generated from h2 / h3), topic tags, and OGP cards
- Callout boxes (default / alert) and collapsible details
- Code blocks, inline code, blockquotes, tables, link cards, and Mermaid diagrams
:::

:::message alert
This is a visual-check sample post used to verify layout and colors.
:::

## Markdown Rendering Check

### Code blocks and quotes

Syntax highlighting supports both light and dark themes.

```ts
export function greet(name: string): string {
  return `Hello, ${name}!`;
}

console.log(greet('k9i.app'));
```

> Inline code renders like `npm run verify`, and blockquotes render with a left accent bar like this.

### Details and tables

:::details Open architecture notes
All build and deployment checks are bundled into a single `npm run verify` command:

1. Type-checking with `astro check`
2. Unit tests with `vitest run`
3. Both production and preview builds plus the draft-leak check
:::

| Item | Stack / Setup | Notes |
| --- | --- | --- |
| Framework | Astro (Static) | Auto-generates OGP images per post |
| Hosting | Cloudflare Workers | Separate production and preview targets |
| Markup | Zenn-compatible Markdown | Link cards, Mermaid, and demo embeds |

### Mermaid and link cards

```mermaid
flowchart LR
  A["Markdown Post"] --> B["Astro Build"]
  B --> C["Production Site"]
  B --> D["Preview Environment"]
```

Standalone project and package URLs automatically expand into link cards.

https://github.com/K9i-0/sozoro

https://github.com/K9i-0/markdown_kit

## Wrap-up

I'll be writing here about things I build and explore around Flutter, Dart, and AI development.
