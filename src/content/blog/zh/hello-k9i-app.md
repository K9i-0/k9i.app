---
title: "k9i.app 正式上线"
emoji: "🐙"
topics: ["Astro", "Cloudflare", "博客"]
published: true
date: 2026-12-06
description: "用于汇总个人作品与开发笔记的站点 k9i.app 正式上线了。这也是兼作文章排版与渲染效果测试的首篇示例文章。"
---

用于汇总个人作品与开发笔记的站点 **k9i.app** 正式上线了。
这篇文章同时兼作博客文章页的外观与各类 Markdown 语法渲染效果的测试示例。

## 站点架构

本站使用 Astro 生成静态页面，并通过 Cloudflare Workers 静态资源对外分发。
文章写作支持与 Zenn 基本一致的扩展语法，未发布的草稿和定时发布文章则仅能在经由 Cloudflare Access 保护的预览环境中查看。

:::message
**本文可验证的功能元素**
- 目录（自动提取 h2 / h3）、话题标签与 OGP 分享卡片
- 提示块（普通 / 警告）与折叠块
- 代码块、行内代码、引用、表格、链接卡片与 Mermaid 图表
:::

:::message alert
这是一篇用于核对排版效果的示例文章，主要用来检查页面布局与配色方案。
:::

## Markdown 语法渲染测试

### 代码块与引用

代码语法高亮同时适配浅色与深色两种主题。

```ts
export function greet(name: string): string {
  return `Hello, ${name}!`;
}

console.log(greet('k9i.app'));
```

> 行内代码会像 `npm run verify` 这样显示，引用块则会像这样在左侧带上强调竖线。

### 折叠块与表格

:::details 展开查看架构笔记
从构建到发布前的全部检查都整合在了 `npm run verify` 一条命令里：

1. 通过 `astro check` 进行类型检查
2. 通过 `vitest run` 运行单元测试
3. 同时构建生产与预览版本，并检查是否混入草稿
:::

| 项目 | 技术与架构 | 备注 |
| --- | --- | --- |
| 框架 | Astro (Static) | 为每篇文章自动生成 OGP 图片 |
| 托管 | Cloudflare Workers | 公开环境与预览环境相互隔离 |
| 语法 | Zenn 兼容 Markdown | 支持链接卡片、Mermaid 与在线演示嵌入 |

### Mermaid 图表与链接卡片

```mermaid
flowchart LR
  A["Markdown 文章"] --> B["Astro 构建"]
  B --> C["公开站点"]
  B --> D["预览环境"]
```

个人作品的仓库或软件包，只需单独写出一行 URL，就会自动渲染为链接卡片。

https://github.com/K9i-0/sozoro

https://github.com/K9i-0/markdown_kit

## 结语

接下来我会在这里陆续记录围绕 Flutter、Dart 与 AI 开发的作品和实验笔记。
