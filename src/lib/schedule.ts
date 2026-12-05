// Scheduled posts: a post with `published: true` and a `date` in the future is
// left out of the build until that date has passed. The site is rebuilt on a
// schedule (.github/workflows/deploy.yml), so the post appears at the first
// build after its date without anyone touching it.

const DAY_MS = 24 * 60 * 60 * 1000;
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

// `date` is a calendar day in Japan and `time` an optional "HH:MM" on that day
// (Japan time, default 00:00). They are separate fields because YAML turns
// `date: 2026-12-09` into midnight UTC, which cannot be told apart from a
// timestamp written as 09:00 in Japan.
export function toPublishTime(date: Date, time = '00:00'): Date {
  if (date.getTime() % DAY_MS !== 0) {
    throw new Error('`date` must be a day such as 2026-12-09; put the time of day in `time: "07:00"`');
  }
  const match = time.match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!match) {
    throw new Error('`time` must be a quoted "HH:MM", such as "07:00"');
  }
  const minutes = Number(match[1]) * 60 + Number(match[2]);
  return new Date(date.getTime() - JST_OFFSET_MS + minutes * 60 * 1000);
}

export function isLive(published: boolean, date: Date, now: Date = new Date()): boolean {
  return published && date.getTime() <= now.getTime();
}
