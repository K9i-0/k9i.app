import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import remarkBreaks from 'remark-breaks';
import remarkDirective from 'remark-directive';
import { remarkDirectiveBlocks } from './src/markdown/directives.mjs';
import { remarkEmbeds } from './src/markdown/embeds.mjs';
import { rehypeArticle } from './src/markdown/rehype.mjs';
import { remarkZennSyntax } from './src/markdown/zenn-syntax.mjs';

export default defineConfig({
  site: 'https://k9i.app',
  output: 'static',
  trailingSlash: 'always',
  integrations: [sitemap()],
  markdown: {
    // Articles are written the way Zenn renders them: a single newline is a
    // line break, `:::message` / `:::details` are callouts, and a line holding
    // only a URL becomes an embed.
    processor: unified({
      smartypants: false,
      remarkPlugins: [
        remarkZennSyntax,
        remarkDirective,
        remarkDirectiveBlocks,
        remarkBreaks,
        remarkEmbeds,
      ],
      rehypePlugins: [rehypeArticle],
    }),
    syntaxHighlight: { type: 'shiki', excludeLangs: ['mermaid'] },
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark-default' },
      defaultColor: false,
      wrap: false,
    },
  },
});
