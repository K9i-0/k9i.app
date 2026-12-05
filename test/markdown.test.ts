import { describe, expect, it } from 'vitest';
import { tweetUrl, youtubeId } from '../src/markdown/embeds.mjs';
import { parseLinkMetadata } from '../src/markdown/link-card-data.mjs';
import { preprocessZennSyntax } from '../src/markdown/zenn-syntax.mjs';

describe('preprocessZennSyntax', () => {
  it('rewrites message and details containers', () => {
    expect(preprocessZennSyntax(':::message')).toBe(':::message');
    expect(preprocessZennSyntax(':::message alert')).toBe(':::message{.alert}');
    expect(preprocessZennSyntax(':::details タイトル [1]')).toBe(':::details[タイトル [1\\]]');
    expect(preprocessZennSyntax('::::details 外側')).toBe('::::details[外側]');
  });

  it('rewrites @[...] embeds and sized images', () => {
    expect(preprocessZennSyntax('@[youtube](abc123XYZ_-)')).toBe(
      'https://www.youtube.com/watch?v=abc123XYZ_-',
    );
    expect(preprocessZennSyntax('@[tweet](https://x.com/a/status/1)')).toBe(
      'https://x.com/a/status/1',
    );
    expect(preprocessZennSyntax('@[demo](/demos/app/)')).toBe('::demo{src="/demos/app/"}');
    expect(preprocessZennSyntax('![図](/images/a.png =250x)')).toBe(
      '<img src="/images/a.png" alt="図" width="250">',
    );
  });

  it('leaves code fences alone and keeps the line count', () => {
    const source = ['```md', ':::message alert', '@[youtube](abc123)', '```', ':::message alert'].join('\n');
    const result = preprocessZennSyntax(source).split('\n');
    expect(result).toHaveLength(5);
    expect(result.slice(0, 4)).toEqual(source.split('\n').slice(0, 4));
    expect(result[4]).toBe(':::message{.alert}');
  });
});

describe('embed URL detection', () => {
  it('finds YouTube video ids', () => {
    expect(youtubeId('https://www.youtube.com/watch?v=sv6l7ZY-i70&t=10')).toBe('sv6l7ZY-i70');
    expect(youtubeId('https://youtu.be/sv6l7ZY-i70')).toBe('sv6l7ZY-i70');
    expect(youtubeId('https://www.youtube.com/shorts/sv6l7ZY-i70')).toBe('sv6l7ZY-i70');
    expect(youtubeId('https://www.youtube.com/@channel')).toBeNull();
    expect(youtubeId('https://example.com/watch?v=sv6l7ZY-i70')).toBeNull();
  });

  it('normalises post URLs for the embed script', () => {
    expect(tweetUrl('https://x.com/jack/status/20?s=20')).toBe('https://twitter.com/jack/status/20');
    expect(tweetUrl('https://twitter.com/jack/status/20')).toBe('https://twitter.com/jack/status/20');
    expect(tweetUrl('https://x.com/jack')).toBeNull();
  });
});

describe('parseLinkMetadata', () => {
  it('reads Open Graph tags and resolves the image', () => {
    const html = `<title>fallback</title>
      <meta content="A &amp; B" property="og:title">
      <meta name="description" content='説明'>
      <meta property="og:image" content="/cover.png">`;
    expect(parseLinkMetadata(html, 'https://example.com/post')).toEqual({
      title: 'A & B',
      description: '説明',
      image: 'https://example.com/cover.png',
    });
  });

  it('falls back to <title> and drops non-https images', () => {
    const html = '<title> Hello </title><meta property="og:image" content="http://example.com/a.png">';
    expect(parseLinkMetadata(html, 'https://example.com/')).toEqual({
      title: 'Hello',
      description: '',
      image: '',
    });
  });
});

describe('scheduled posts', async () => {
  const { isLive, toPublishTime } = await import('../src/lib/schedule');

  it('reads the date as a day in Japan, with an optional time', () => {
    const day = new Date('2026-12-09');
    expect(toPublishTime(day).toISOString()).toBe('2026-12-08T15:00:00.000Z');
    expect(toPublishTime(day, '09:00').toISOString()).toBe('2026-12-09T00:00:00.000Z');
    expect(toPublishTime(day, '23:30').toISOString()).toBe('2026-12-09T14:30:00.000Z');
  });

  it('rejects a timestamp in date and a malformed time', () => {
    expect(() => toPublishTime(new Date('2026-12-09T07:00:00+09:00'))).toThrow(/date/);
    expect(() => toPublishTime(new Date('2026-12-09'), '7:00')).toThrow(/time/);
    expect(() => toPublishTime(new Date('2026-12-09'), '24:00')).toThrow(/time/);
  });

  it('goes live only when published and due', () => {
    const date = toPublishTime(new Date('2026-12-09'));
    expect(isLive(true, date, new Date('2026-12-08T23:59:59+09:00'))).toBe(false);
    expect(isLive(true, date, new Date('2026-12-09T00:00:00+09:00'))).toBe(true);
    expect(isLive(false, date, new Date('2026-12-10T00:00:00+09:00'))).toBe(false);
  });
});
