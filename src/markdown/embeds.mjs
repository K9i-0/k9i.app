import { visit } from 'unist-util-visit';
import { escapeHtml } from './html.mjs';
import { getLinkMetadata } from './link-card-data.mjs';

export function youtubeId(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  const host = parsed.hostname.replace(/^(www|m)\./, '');
  let id = null;
  if (host === 'youtu.be') {
    id = parsed.pathname.slice(1);
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (parsed.pathname === '/watch') {
      id = parsed.searchParams.get('v');
    } else {
      id = parsed.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1] ?? null;
    }
  }
  return id && /^[\w-]{6,20}$/.test(id) ? id : null;
}

export function tweetUrl(url) {
  const match = url.match(
    /^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/(\w+)\/status\/(\d+)/,
  );
  // The embed script only recognises the twitter.com form of the link.
  return match ? `https://twitter.com/${match[1]}/status/${match[2]}` : null;
}

export function youtubeHtml(id) {
  return (
    `<div class="embed embed-youtube" data-youtube-id="${id}">` +
    `<button type="button" class="embed-launch" aria-label="YouTube 動画を再生">` +
    `<img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy" decoding="async">` +
    `<span class="embed-play" aria-hidden="true"></span>` +
    `</button></div>`
  );
}

export function tweetHtml(url) {
  return (
    `<div class="embed embed-tweet"><blockquote class="twitter-tweet" data-dnt="true">` +
    `<a href="${escapeHtml(url)}">${escapeHtml(url)}</a></blockquote></div>`
  );
}

export function demoHtml(src) {
  const safe = escapeHtml(src);
  return (
    `<div class="embed embed-demo" data-demo-src="${safe}">` +
    `<button type="button" class="embed-launch embed-demo-launch">` +
    `<span class="embed-demo-label">デモを起動</span>` +
    `<span class="embed-demo-note">Flutter Web を読み込みます（数MB）</span>` +
    `</button>` +
    `<a class="embed-demo-open" href="${safe}" target="_blank" rel="noopener noreferrer">別タブで開く</a>` +
    `</div>`
  );
}

export function linkCardHtml(url, meta) {
  let host = url;
  try {
    host = new URL(url).hostname;
  } catch {}
  const title = meta?.title || url;
  const description = meta?.description
    ? `<span class="link-card-desc">${escapeHtml(meta.description)}</span>`
    : '';
  const image = meta?.image
    ? `<img class="link-card-image" src="${escapeHtml(meta.image)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">`
    : '';
  return (
    `<a class="link-card" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">` +
    `<span class="link-card-body"><span class="link-card-title">${escapeHtml(title)}</span>` +
    `${description}<span class="link-card-host">${escapeHtml(host)}</span></span>${image}</a>`
  );
}

// A paragraph that holds nothing but a URL, as Zenn treats it.
function bareUrl(node) {
  if (node.type !== 'paragraph' || node.children.length !== 1) {
    return null;
  }
  const [child] = node.children;
  if (child.type !== 'link' || child.children.length !== 1) {
    return null;
  }
  const [label] = child.children;
  if (label.type !== 'text' || !/^https?:\/\//.test(child.url)) {
    return null;
  }
  const same = (a, b) => a.replace(/\/$/, '') === b.replace(/\/$/, '');
  return same(label.value, child.url) ? child.url : null;
}

export function remarkEmbeds() {
  return async (tree) => {
    const jobs = [];
    visit(tree, 'paragraph', (node, index, parent) => {
      const url = bareUrl(node);
      if (!url || !parent || parent.type === 'listItem') {
        return;
      }
      const replace = (value) => {
        parent.children[index] = { type: 'html', value };
      };
      const video = youtubeId(url);
      if (video) {
        replace(youtubeHtml(video));
        return;
      }
      const tweet = tweetUrl(url);
      if (tweet) {
        replace(tweetHtml(tweet));
        return;
      }
      jobs.push(getLinkMetadata(url).then((meta) => replace(linkCardHtml(url, meta))));
    });
    await Promise.all(jobs);
  };
}
