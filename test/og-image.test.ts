import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { OG_HEIGHT, OG_WIDTH, renderOgImage, renderSiteOgImage } from '../src/lib/og-image';
import { TAKOSAN_SILHOUETTE_PATH } from '../src/lib/takosan';

function pngDimensions(bytes: Uint8Array) {
  // PNG signature: 89 50 4E 47 0D 0A 1A 0A
  expect(Array.from(bytes.slice(0, 8))).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return {
    width: view.getUint32(16),
    height: view.getUint32(20),
  };
}

describe('OGP images and Takosan asset', () => {
  it('keeps public/favicon.svg in sync with TAKOSAN_SILHOUETTE_PATH', () => {
    const svg = fs.readFileSync('public/favicon.svg', 'utf8');
    expect(svg).toContain(`d="${TAKOSAN_SILHOUETTE_PATH}"`);
  });

  it('renders a Japanese article OGP PNG at 1200x630', async () => {
    const png = await renderOgImage({
      title: 'AI時代だからこそ取れる「コアパッケージの自前化」というパフォーマンス戦略',
      topics: ['Flutter', 'Dart', 'AI', 'markdown', 'パフォーマンス'],
      date: '2026.12.09',
      locale: 'ja',
    });
    expect(pngDimensions(png)).toEqual({ width: OG_WIDTH, height: OG_HEIGHT });
  });

  it('renders an English article OGP PNG at 1200x630', async () => {
    const png = await renderOgImage({
      title: 'Owning Your Core Packages: A Performance Strategy Enabled by AI',
      topics: ['Flutter', 'Dart', 'AI', 'markdown', 'Performance'],
      date: '2026.12.09',
      locale: 'en',
    });
    expect(pngDimensions(png)).toEqual({ width: OG_WIDTH, height: OG_HEIGHT });
  });

  it('renders a Simplified Chinese article OGP PNG at 1200x630', async () => {
    const png = await renderOgImage({
      title: '在 AI 时代，自研核心包为何成为值得考虑的性能优化策略',
      topics: ['Flutter', 'Dart', 'AI', 'markdown', '性能优化'],
      date: '2026.12.09',
      locale: 'zh',
    });
    expect(pngDimensions(png)).toEqual({ width: OG_WIDTH, height: OG_HEIGHT });
  });

  it('renders an article OGP PNG without topics or date', async () => {
    const png = await renderOgImage({ title: '短いタイトル' });
    expect(pngDimensions(png)).toEqual({ width: OG_WIDTH, height: OG_HEIGHT });
  });

  it('renders site OGP PNGs for ja, en, and zh at 1200x630', async () => {
    const cases = [
      { locale: 'ja' as const, description: 'K9i（Kota Hayashi）の制作物と開発メモ。' },
      { locale: 'en' as const, description: 'Projects and dev notes by K9i (Kota Hayashi).' },
      { locale: 'zh' as const, description: 'K9i（Kota Hayashi）的作品与开发笔记。' },
    ];
    for (const { locale, description } of cases) {
      const png = await renderSiteOgImage({
        name: 'K9i',
        description,
        domain: 'k9i.app',
        locale,
      });
      expect(pngDimensions(png)).toEqual({ width: OG_WIDTH, height: OG_HEIGHT });
    }
  });
});
