// Scheduled posts: a post with `published: true` and a `date` in the future is
// left out of the build until that date has passed. The site is rebuilt on a
// schedule (.github/workflows/deploy.yml), so the post appears at the first
// build after its date without anyone touching it.

const DAY_MS = 24 * 60 * 60 * 1000;
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

// A date written without a time (`date: 2026-12-09`) is parsed as midnight
// UTC, which is 09:00 in Japan. Posts are meant to go out when the day starts
// in Japan, so such a value is read as 00:00 JST instead. Write a full
// timestamp (`2026-12-09T07:00:00+09:00`) to pick another time.
export function toPublishTime(date: Date): Date {
  return date.getTime() % DAY_MS === 0 ? new Date(date.getTime() - JST_OFFSET_MS) : date;
}

export function isLive(published: boolean, date: Date, now: Date = new Date()): boolean {
  return published && date.getTime() <= now.getTime();
}
