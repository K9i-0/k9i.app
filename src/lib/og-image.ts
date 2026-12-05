import fs from 'node:fs';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { loadDefaultJapaneseParser } from 'budoux';
import satori from 'satori';

const FONT_DIR = path.join(process.cwd(), 'node_modules/@fontsource/noto-sans-jp/files');
const font = (file: string) => fs.readFileSync(path.join(FONT_DIR, file));

let fonts: Parameters<typeof satori>[1]['fonts'] | undefined;
function loadFonts() {
  // The two files need different family names: satori does not fall back
  // between fonts that share one, and Japanese glyphs come out as boxes.
  fonts ??= [
    { name: 'Latin', weight: 700, style: 'normal', data: font('noto-sans-jp-latin-700-normal.woff') },
    { name: 'Japanese', weight: 700, style: 'normal', data: font('noto-sans-jp-japanese-700-normal.woff') },
    { name: 'Latin', weight: 500, style: 'normal', data: font('noto-sans-jp-latin-500-normal.woff') },
    { name: 'Japanese', weight: 500, style: 'normal', data: font('noto-sans-jp-japanese-500-normal.woff') },
  ];
  return fonts;
}

const parser = loadDefaultJapaneseParser();

const el = (type: string, style: Record<string, unknown>, children?: unknown) => ({
  type,
  props: { style, children },
});

export async function renderOgImage(title: string, footer: string): Promise<Uint8Array> {
  // Break only between phrases, so a word never splits across lines.
  const phrases = parser.parse(title);
  const fontSize = title.length > 44 ? 52 : title.length > 28 ? 60 : 70;

  const tree = el(
    'div',
    {
      width: '100%',
      height: '100%',
      display: 'flex',
      padding: 36,
      background: 'linear-gradient(135deg, #2f6fed 0%, #7a5af8 100%)',
      fontFamily: 'Latin, Japanese',
    },
    el(
      'div',
      {
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '56px 64px',
        borderRadius: 28,
        background: '#ffffff',
        color: '#14171f',
      },
      [
        el(
          'div',
          { display: 'flex', flexWrap: 'wrap', fontSize, fontWeight: 700, lineHeight: 1.4 },
          phrases.map((phrase) => el('span', {}, phrase)),
        ),
        el(
          'div',
          { display: 'flex', alignItems: 'center', fontSize: 32, fontWeight: 500, color: '#4a5263' },
          footer,
        ),
      ],
    ),
  );

  const svg = await satori(tree as Parameters<typeof satori>[0], {
    width: 1200,
    height: 630,
    fonts: loadFonts(),
  });
  return new Resvg(svg).render().asPng();
}
