// Fails when anything from a draft or a not-yet-due scheduled post ended up in dist/.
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

const drafts = fs
  .readdirSync(contentDir)
  .filter((file) => file.endsWith('.md'))
  .map((file) => {
    const source = fs.readFileSync(path.join(contentDir, file), 'utf8');
    const frontmatter = source.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
    const title = frontmatter.match(/^title:\s*["']?(.*?)["']?\s*$/m)?.[1] ?? '';
    return {
      slug: file.replace(/\.md$/, ''),
      title,
      live: /^published:\s*true\s*$/m.test(frontmatter) && publishTime(frontmatter, file) <= Date.now(),
    };
  })
  .filter((post) => !post.live);

const files = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else files.push(full);
  }
})(dist);

const leaks = [];
for (const file of files) {
  const relative = path.relative(dist, file);
  const isText = /\.(html|xml|txt|json|js|css)$/.test(file);
  const text = isText ? fs.readFileSync(file, 'utf8') : '';
  for (const draft of drafts) {
    if (relative.split(path.sep).includes(draft.slug)) {
      leaks.push(`${relative}: path of draft "${draft.slug}"`);
    } else if (text.includes(`/blog/${draft.slug}/`)) {
      leaks.push(`${relative}: link to draft "${draft.slug}"`);
    } else if (draft.title && text.includes(draft.title)) {
      leaks.push(`${relative}: title of draft "${draft.slug}"`);
    }
  }
}

if (leaks.length > 0) {
  console.error(`Draft content found in dist/:\n${leaks.map((leak) => `  ${leak}`).join('\n')}`);
  process.exit(1);
}
console.log(`dist/ is clean: ${drafts.length} draft(s) checked against ${files.length} file(s).`);
