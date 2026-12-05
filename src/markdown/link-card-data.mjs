import fs from 'node:fs';
import path from 'node:path';

// Link card metadata is fetched once and committed, so builds are repeatable
// and work offline. Delete an entry to refetch it.
const CACHE_PATH = path.join(process.cwd(), 'data', 'link-cards.json');
const TIMEOUT_MS = 6000;

let cache;
const pending = new Map();

function loadCache() {
  if (!cache) {
    try {
      cache = JSON.parse(fs.readFileSync(CACHE_PATH, 'utf8'));
    } catch {
      cache = {};
    }
  }
  return cache;
}

function saveCache() {
  const sorted = Object.fromEntries(
    Object.entries(cache).sort(([a], [b]) => a.localeCompare(b)),
  );
  fs.mkdirSync(path.dirname(CACHE_PATH), { recursive: true });
  fs.writeFileSync(CACHE_PATH, `${JSON.stringify(sorted, null, 2)}\n`);
}

const decodeEntities = (value) =>
  value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

export function parseLinkMetadata(html, url) {
  const meta = {};
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const key = tag.match(/\b(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase();
    const content = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    if (key && content && !(key in meta)) {
      meta[key] = decodeEntities(content[1] ?? content[2] ?? '').trim();
    }
  }
  const titleTag = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const title = meta['og:title'] || (titleTag ? decodeEntities(titleTag).trim() : '');
  const description = meta['og:description'] || meta.description || '';
  let image = meta['og:image'] || '';
  if (image) {
    try {
      image = new URL(image, url).href;
    } catch {
      image = '';
    }
  }
  if (!/^https:\/\//.test(image)) {
    image = '';
  }
  return {
    title: title.replace(/\s+/g, ' ').slice(0, 140),
    description: description.replace(/\s+/g, ' ').slice(0, 200),
    image,
  };
}

async function fetchMetadata(url) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    redirect: 'follow',
    headers: {
      'user-agent': 'Mozilla/5.0 (compatible; link-card-fetcher)',
      accept: 'text/html,application/xhtml+xml',
    },
  });
  if (!response.ok || !(response.headers.get('content-type') ?? '').includes('html')) {
    throw new Error(`HTTP ${response.status}`);
  }
  const html = (await response.text()).slice(0, 500_000);
  return parseLinkMetadata(html, url);
}

// Never throws: a link whose metadata can't be fetched still gets a plain card.
export async function getLinkMetadata(url) {
  const known = loadCache()[url];
  if (known) {
    return known;
  }
  if (process.env.LINK_CARDS_OFFLINE === '1') {
    return null;
  }
  if (!pending.has(url)) {
    pending.set(
      url,
      fetchMetadata(url)
        .then((data) => {
          if (data.title) {
            cache[url] = data;
            saveCache();
            return data;
          }
          return null;
        })
        .catch((error) => {
          console.warn(`[link-card] ${url}: ${error.message}`);
          return null;
        }),
    );
  }
  return pending.get(url);
}
