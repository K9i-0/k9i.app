// Rewrites Zenn-flavoured Markdown into syntax the remark pipeline understands.
// Runs on the raw source, line by line, and never changes the number of lines.

const FENCE = /^\s{0,3}(`{3,}|~{3,})/;
const CONTAINER = /^(\s*)(:{3,})\s*(message|details)(?:[ \t]+(.*?))?\s*$/;
const AT_EMBED = /^@\[(youtube|tweet|card|demo)\]\((\S+?)\)\s*$/;
const SIZED_IMAGE = /!\[([^\]]*)\]\((\S+?)\s+=(\d+)x\)/g;

const escapeAttr = (value) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function rewriteLine(line) {
  const container = line.match(CONTAINER);
  if (container) {
    const [, indent, colons, name, rest = ''] = container;
    if (name === 'message') {
      return `${indent}${colons}message${rest === 'alert' ? '{.alert}' : ''}`;
    }
    const label = rest.replace(/\\/g, '\\\\').replace(/\]/g, '\\]');
    return `${indent}${colons}details${label ? `[${label}]` : ''}`;
  }

  const embed = line.match(AT_EMBED);
  if (embed) {
    const [, kind, target] = embed;
    if (kind === 'youtube') {
      return /^https?:\/\//.test(target)
        ? target
        : `https://www.youtube.com/watch?v=${target}`;
    }
    if (kind === 'demo') {
      return `::demo{src="${escapeAttr(target)}"}`;
    }
    return target;
  }

  return line.replace(
    SIZED_IMAGE,
    (_, alt, src, width) =>
      `<img src="${escapeAttr(src)}" alt="${escapeAttr(alt)}" width="${width}">`,
  );
}

export function preprocessZennSyntax(source) {
  let fence = null;
  return source
    .split('\n')
    .map((line) => {
      const match = line.match(FENCE);
      if (fence) {
        if (match && match[1][0] === fence[0] && match[1].length >= fence.length) {
          fence = null;
        }
        return line;
      }
      if (match) {
        fence = match[1];
        return line;
      }
      return rewriteLine(line);
    })
    .join('\n');
}

// remark plugin: wraps the parser so the rewrite happens before parsing.
export function remarkZennSyntax() {
  const parser = this.parser;
  if (typeof parser !== 'function') {
    throw new Error('remarkZennSyntax must be added after remark-parse');
  }
  this.parser = (document, file) => {
    const rewritten = preprocessZennSyntax(String(document));
    if (file) {
      file.data.zennSource = rewritten;
    }
    return parser(rewritten, file);
  };
}
