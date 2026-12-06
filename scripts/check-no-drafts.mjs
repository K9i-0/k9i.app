// Fails when anything from a draft or a not-yet-due scheduled post ended up in dist/.
// Scans all locales recursively under src/content/blog/.
// Run after `npm run build`, before deploying.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dist = path.join(root, 'dist');
const contentDir = path.join(root, 'src/content/blog');

// Reads the raw frontmatter on purpose, independently of the build:
// `date` is a day in Japan, `time` an optional "HH:MM" on that day.
function publishTime(frontmatter, file) {
  const field = (name) =>
    frontmatter.match(new RegExp(`^${name}:\\s*["']?(.*?)["']?\\s*(?:#.*)?$`, 'm'))?.[1];
  const date = field('date') ?? '';
  const time = field('time') ?? '00:00';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    console.error(`${file}: date must be YYYY-MM-DD and time, if set, "HH:MM"`);
    process.exit(1);
  }
  return Date.parse(`${date}T${time}:00+09:00`);
}

function walkFiles(dir) {
  const result = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) result.push(...walkFiles(full));
    else result.push(full);
  }
  return result;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const markdownFiles = walkFiles(contentDir).filter((file) => file.endsWith('.md'));

const posts = markdownFiles.map((fullPath) => {
  const relPath = path.relative(contentDir, fullPath).split(path.sep).join('/');
  const dirName = path.posix.dirname(relPath);
  const locale = dirName === '.' ? '' : dirName;
  const slug = path.posix.basename(relPath, '.md');
  const source = fs.readFileSync(fullPath, 'utf8');
  const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
  const title = frontmatter.match(/^title:\s*["']?(.*?)["']?\s*$/m)?.[1] ?? '';
  const live =
    /^published:\s*true\s*$/m.test(frontmatter) && publishTime(frontmatter, relPath) <= Date.now();
  return { relPath, locale, slug, title, live };
});

const liveSlugs = new Set(posts.filter((post) => post.live).map((post) => post.slug));
const liveTitles = new Set(posts.filter((post) => post.live && post.title).map((post) => post.title));
const drafts = posts.filter((post) => !post.live);

const files = walkFiles(dist);
const leaks = [];

for (const file of files) {
  const relative = path.relative(dist, file).split(path.sep).join('/');
  const segments = relative.split('/');
  const isText = /\.(html|xml|txt|json|js|css)$/.test(file);
  const text = isText ? fs.readFileSync(file, 'utf8') : '';

  for (const draft of drafts) {
    const distPrefix = draft.locale ? `${draft.locale}/blog/${draft.slug}/` : `blog/${draft.slug}/`;
    const urlPath = `/${distPrefix}`;
    const slugIsLiveElsewhere = liveSlugs.has(draft.slug);

    if (relative.startsWith(distPrefix) || relative === distPrefix.slice(0, -1)) {
      leaks.push(`${relative}: path of draft "${draft.relPath}"`);
      continue;
    }

    if (!slugIsLiveElsewhere && segments.includes(draft.slug)) {
      leaks.push(`${relative}: path segment of draft "${draft.relPath}"`);
      continue;
    }

    if (isText) {
      const linkPattern = draft.locale
        ? new RegExp(escapeRegex(urlPath))
        : new RegExp(`(?:^|["'(\\s>]|https?:\\/\\/[^/\\s"'<>]+)${escapeRegex(urlPath)}`);

      if (linkPattern.test(text)) {
        leaks.push(`${relative}: link to draft "${draft.relPath}" (${urlPath})`);
        continue;
      }

      if (!slugIsLiveElsewhere) {
        const anyLocaleUrl = ['/blog/', '/en/blog/', '/zh/blog/'].find((prefix) =>
          text.includes(`${prefix}${draft.slug}/`),
        );
        if (anyLocaleUrl) {
          leaks.push(`${relative}: link to draft "${draft.relPath}" (${anyLocaleUrl}${draft.slug}/)`);
          continue;
        }
      }

      if (draft.title && !liveTitles.has(draft.title) && text.includes(draft.title)) {
        leaks.push(`${relative}: title of draft "${draft.relPath}"`);
      }
    }
  }
}

if (leaks.length > 0) {
  console.error(`Draft content found in dist/:\n${leaks.map((leak) => `  ${leak}`).join('\n')}`);
  process.exit(1);
}
console.log(
  `dist/ is clean: ${drafts.length} draft(s) across ${posts.length} post(s) checked against ${files.length} file(s).`,
);
