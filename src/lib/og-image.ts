import fs from 'node:fs';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { loadDefaultJapaneseParser } from 'budoux';
import satori from 'satori';
import { takosanDataUri } from './takosan';

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

const FONT_DIR = path.join(process.cwd(), 'node_modules/@fontsource/noto-sans-jp/files');
const font = (file: string) => fs.readFileSync(path.join(FONT_DIR, file));

let fonts: Parameters<typeof satori>[1]['fonts'] | undefined;
function loadFonts() {
  // The two files need different family names: satori does not fall back
  // between fonts that share one, and Japanese glyphs come out as boxes.
  fonts ??= [
    { name: 'Latin', weight: 800, style: 'normal', data: font('noto-sans-jp-latin-800-normal.woff') },
    {
      name: 'Japanese',
      weight: 800,
      style: 'normal',
      data: font('noto-sans-jp-japanese-800-normal.woff'),
    },
    { name: 'Latin', weight: 700, style: 'normal', data: font('noto-sans-jp-latin-700-normal.woff') },
    {
      name: 'Japanese',
      weight: 700,
      style: 'normal',
      data: font('noto-sans-jp-japanese-700-normal.woff'),
    },
    { name: 'Latin', weight: 500, style: 'normal', data: font('noto-sans-jp-latin-500-normal.woff') },
    {
      name: 'Japanese',
      weight: 500,
      style: 'normal',
      data: font('noto-sans-jp-japanese-500-normal.woff'),
    },
  ];
  return fonts;
}

const parser = loadDefaultJapaneseParser();

const TAKOSAN_INK = takosanDataUri('#1d1d21');
const TAKOSAN_CREAM = takosanDataUri('#f3ead9');

type Props = Record<string, unknown>;
const el = (type: string, props: Props, children?: unknown) => ({
  type,
  props: children === undefined ? props : { ...props, children },
});

function cardShell(children: unknown[]) {
  return el(
    'div',
    {
      style: {
        width: OG_WIDTH,
        height: OG_HEIGHT,
        display: 'flex',
        position: 'relative',
        background: 'linear-gradient(135deg, #181b23 0%, #111319 60%, #151b29 100%)',
        fontFamily: 'Latin, Japanese',
        color: '#f5f1e8',
        overflow: 'hidden',
      },
    },
    [
      // Soft top-right accent glow
      el('div', {
        style: {
          position: 'absolute',
          top: -180,
          right: -120,
          width: 600,
          height: 600,
          borderRadius: 999,
          background:
            'radial-gradient(circle, rgba(111, 158, 255, 0.18) 0%, rgba(111, 158, 255, 0) 68%)',
        },
      }),
      // Soft bottom-left warm glow
      el('div', {
        style: {
          position: 'absolute',
          bottom: -220,
          left: -120,
          width: 560,
          height: 560,
          borderRadius: 999,
          background:
            'radial-gradient(circle, rgba(243, 234, 217, 0.09) 0%, rgba(243, 234, 217, 0) 68%)',
        },
      }),
      // Subtle inset border frame
      el('div', {
        style: {
          position: 'absolute',
          top: 24,
          left: 24,
          width: OG_WIDTH - 48,
          height: OG_HEIGHT - 48,
          borderRadius: 24,
          border: '1.5px solid rgba(243, 234, 217, 0.14)',
        },
      }),
      ...children,
    ],
  );
}

async function toPng(tree: unknown): Promise<Uint8Array> {
  const svg = await satori(tree as Parameters<typeof satori>[0], {
    width: OG_WIDTH,
    height: OG_HEIGHT,
    fonts: loadFonts(),
  });
  return new Resvg(svg).render().asPng();
}

export interface ArticleOgOptions {
  title: string;
  topics?: readonly string[];
  date?: string;
  siteName?: string;
  domain?: string;
}

export async function renderOgImage({
  title,
  topics = [],
  date,
  siteName = 'K9i',
  domain = 'k9i.app',
}: ArticleOgOptions): Promise<Uint8Array> {
  // Break only between phrases, so a word never splits across lines.
  const phrases = parser.parse(title);
  const fontSize =
    title.length > 54 ? 44 : title.length > 42 ? 48 : title.length > 28 ? 54 : title.length > 16 ? 62 : 70;

  const visibleTopics = topics.slice(0, 5);

  const tree = cardShell([
    // Watermark Takosan in the bottom-right corner
    el('img', {
      src: TAKOSAN_CREAM,
      width: 300,
      height: 300,
      style: {
        position: 'absolute',
        right: 28,
        bottom: 24,
        opacity: 0.065,
      },
    }),
    // Main content box (explicitly sized to stay inside the 1200x630 frame)
    el(
      'div',
      {
        style: {
          position: 'absolute',
          top: 64,
          left: 76,
          width: OG_WIDTH - 152,
          height: OG_HEIGHT - 128,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        },
      },
      [
        // Top row: topic badges or section badge
        el(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
            },
          },
          visibleTopics.length > 0
            ? visibleTopics.map((topic) =>
                el(
                  'div',
                  {
                    style: {
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '6px 18px',
                      borderRadius: 999,
                      background: 'rgba(243, 234, 217, 0.07)',
                      border: '1px solid rgba(243, 234, 217, 0.18)',
                      fontSize: 21,
                      fontWeight: 500,
                      color: '#e7decb',
                    },
                  },
                  [
                    el('span', { style: { color: '#7fa8ff', fontWeight: 700 } }, '#'),
                    el('span', {}, topic),
                  ],
                ),
              )
            : [
                el(
                  'div',
                  {
                    style: {
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '6px 18px',
                      borderRadius: 999,
                      background: 'rgba(127, 168, 255, 0.12)',
                      border: '1px solid rgba(127, 168, 255, 0.28)',
                      fontSize: 20,
                      fontWeight: 700,
                      color: '#a9c5ff',
                      letterSpacing: '0.08em',
                    },
                  },
                  'BLOG',
                ),
              ],
        ),

        // Middle: Article title
        el(
          'div',
          {
            style: {
              display: 'flex',
              flexWrap: 'wrap',
              alignContent: 'center',
              maxWidth: 870,
              fontSize,
              fontWeight: 800,
              lineHeight: 1.38,
              letterSpacing: '-0.015em',
              color: '#faf6ee',
            },
          },
          phrases.map((phrase) =>
            el('span', { style: phrase.length <= 18 ? { whiteSpace: 'nowrap' } : {} }, phrase),
          ),
        ),

        // Bottom: Author brand and date
        el(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: 24,
              borderTop: '1.5px solid rgba(243, 234, 217, 0.14)',
            },
          },
          [
            el(
              'div',
              { style: { display: 'flex', alignItems: 'center', gap: 18 } },
              [
                el(
                  'div',
                  {
                    style: {
                      width: 56,
                      height: 56,
                      borderRadius: 15,
                      background: '#f3ead9',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    },
                  },
                  el('img', {
                    src: TAKOSAN_INK,
                    width: 44,
                    height: 44,
                  }),
                ),
                el(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: 2 } },
                  [
                    el(
                      'div',
                      { style: { fontSize: 28, fontWeight: 700, color: '#f3ead9', lineHeight: 1.2 } },
                      siteName,
                    ),
                    el(
                      'div',
                      { style: { fontSize: 20, fontWeight: 500, color: '#9ba3b5', lineHeight: 1.2 } },
                      domain,
                    ),
                  ],
                ),
              ],
            ),
            date
              ? el(
                  'div',
                  {
                    style: {
                      fontSize: 23,
                      fontWeight: 500,
                      color: '#b0b7c7',
                      letterSpacing: '0.02em',
                    },
                  },
                  date,
                )
              : el('div', { style: { display: 'flex' } }),
          ],
        ),
      ],
    ),
  ]);

  return toPng(tree);
}

export interface SiteOgOptions {
  name: string;
  description: string;
  domain: string;
}

export async function renderSiteOgImage({
  name,
  description,
  domain,
}: SiteOgOptions): Promise<Uint8Array> {
  const descPhrases = parser.parse(description);

  const tree = cardShell([
    el(
      'div',
      {
        style: {
          position: 'absolute',
          top: 0,
          left: 96,
          width: OG_WIDTH - 192,
          height: OG_HEIGHT,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        },
      },
      [
        el(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: 22, maxWidth: 660 } },
          [
            el(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  fontSize: 22,
                  fontWeight: 500,
                  color: '#9db8f2',
                  letterSpacing: '0.06em',
                },
              },
              [
                el('div', {
                  style: {
                    width: 10,
                    height: 10,
                    borderRadius: 999,
                    background: '#7fa8ff',
                  },
                }),
                el('span', {}, domain),
              ],
            ),
            el(
              'div',
              {
                style: {
                  fontSize: 92,
                  fontWeight: 800,
                  color: '#faf6ee',
                  lineHeight: 1.05,
                  letterSpacing: '-0.02em',
                },
              },
              name,
            ),
            el(
              'div',
              {
                style: {
                  display: 'flex',
                  flexWrap: 'wrap',
                  fontSize: 30,
                  fontWeight: 500,
                  color: '#c7c2b8',
                  lineHeight: 1.5,
                },
              },
              descPhrases.map((phrase) => el('span', {}, phrase)),
            ),
          ],
        ),
        el(
          'div',
          {
            style: {
              width: 270,
              height: 270,
              borderRadius: 56,
              background: '#f3ead9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
            },
          },
          el('img', {
            src: TAKOSAN_INK,
            width: 214,
            height: 214,
          }),
        ),
      ],
    ),
  ]);

  return toPng(tree);
}
