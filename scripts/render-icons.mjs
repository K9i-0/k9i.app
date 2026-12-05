// Renders the raster icons from public/favicon.svg. Run by hand after changing
// the SVG (`node scripts/render-icons.mjs`); the results are committed.
import fs from 'node:fs';
import { Resvg } from '@resvg/resvg-js';

const svg = fs.readFileSync('public/favicon.svg', 'utf8');
const png = (source, size) =>
  new Resvg(source, { fitTo: { mode: 'width', value: size } }).render().asPng();

// Home-screen icon: iOS fills transparency with black, so give it a background.
const inner = svg.replace(/<svg[^>]*>/, '').replace('</svg>', '');
const tile = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#f3ead9"/><svg x="8" y="8" width="48" height="48" viewBox="0 0 64 64">${inner}</svg></svg>`;
fs.writeFileSync('public/apple-touch-icon.png', png(tile, 180));

// favicon.ico for clients that ask for it directly: one 32px PNG in an ICO wrapper.
const image = png(svg, 32);
const header = Buffer.alloc(22);
header.writeUInt16LE(1, 2); // type: icon
header.writeUInt16LE(1, 4); // image count
header.writeUInt8(32, 6); // width
header.writeUInt8(32, 7); // height
header.writeUInt16LE(1, 10); // colour planes
header.writeUInt16LE(32, 12); // bits per pixel
header.writeUInt32LE(image.length, 14);
header.writeUInt32LE(22, 18); // offset of the image data
fs.writeFileSync('public/favicon.ico', Buffer.concat([header, image]));
