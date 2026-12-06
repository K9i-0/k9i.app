import { describe, expect, it } from 'vitest';
import {
  computeReadingProgress,
  resolveReadingHeader,
  type HeadingPosition,
} from '../src/lib/reading-header';

const HEADER_BOTTOM = 60;

describe('resolveReadingHeader', () => {
  it('stays inactive when there are no h2 headings', () => {
    expect(resolveReadingHeader([], HEADER_BOTTOM)).toEqual({
      active: false,
      h2: null,
      h3: null,
    });
    expect(
      resolveReadingHeader(
        [{ id: 'sub', text: '小見出しだけ', depth: 3, top: -100 }],
        HEADER_BOTTOM,
      ),
    ).toEqual({
      active: false,
      h2: null,
      h3: null,
    });
  });

  it('stays inactive until the first h2 reaches the header bottom', () => {
    const headings: HeadingPosition[] = [
      { id: 'intro', text: 'はじめに', depth: 2, top: 80 },
      { id: 'detail', text: '詳細', depth: 3, top: 320 },
    ];
    expect(resolveReadingHeader(headings, HEADER_BOTTOM)).toEqual({
      active: false,
      h2: null,
      h3: null,
    });
  });

  it('shows only h2 right after passing the first h2', () => {
    const headings: HeadingPosition[] = [
      { id: 'intro', text: 'はじめに', depth: 2, top: 60 },
      { id: 'detail', text: '詳細', depth: 3, top: 300 },
    ];
    expect(resolveReadingHeader(headings, HEADER_BOTTOM)).toEqual({
      active: true,
      h2: { id: 'intro', text: 'はじめに' },
      h3: null,
    });
  });

  it('shows both h2 and h3 when inside a subsection', () => {
    const headings: HeadingPosition[] = [
      { id: 'issues', text: 'どういった課題があったのか', depth: 2, top: -400 },
      { id: 'issue-1', text: '1. 表示がガタつく', depth: 3, top: -120 },
      { id: 'issue-2', text: '2. 選択が消える', depth: 3, top: 340 },
    ];
    expect(resolveReadingHeader(headings, HEADER_BOTTOM)).toEqual({
      active: true,
      h2: { id: 'issues', text: 'どういった課題があったのか' },
      h3: { id: 'issue-1', text: '1. 表示がガタつく' },
    });
  });

  it('clears h3 when entering the next h2, including anchor jumps at scroll-padding-top', () => {
    const headings: HeadingPosition[] = [
      { id: 'issues', text: 'どういった課題があったのか', depth: 2, top: -900 },
      { id: 'issue-1', text: '1. 表示がガタつく', depth: 3, top: -400 },
      // `scroll-padding-top: 5rem` lands at 80px, within headerBottom (60) + switchMargin (24).
      { id: 'solution', text: 'どうやって進めたのか', depth: 2, top: 80 },
      { id: 'cost', text: '所要時間とコスト', depth: 3, top: 420 },
    ];
    expect(resolveReadingHeader(headings, HEADER_BOTTOM)).toEqual({
      active: true,
      h2: { id: 'solution', text: 'どうやって進めたのか' },
      h3: null,
    });
  });

  it('ignores stray h3 headings that appear before the first h2', () => {
    const headings: HeadingPosition[] = [
      { id: 'stray', text: '前置き', depth: 3, top: -200 },
      { id: 'chapter-1', text: '第1章', depth: 2, top: 40 },
    ];
    expect(resolveReadingHeader(headings, HEADER_BOTTOM)).toEqual({
      active: true,
      h2: { id: 'chapter-1', text: '第1章' },
      h3: null,
    });
  });
});

describe('computeReadingProgress', () => {
  it('computes progress from 0 to 1 up to the end of prose', () => {
    const base = {
      viewportHeight: 800,
      documentHeight: 3200,
      proseBottomDocY: 2800,
    };
    // maxScroll = min(2800 - 800, 3200 - 800) = 2000
    expect(computeReadingProgress({ ...base, scrollY: 0 })).toBe(0);
    expect(computeReadingProgress({ ...base, scrollY: 1000 })).toBe(0.5);
    expect(computeReadingProgress({ ...base, scrollY: 2000 })).toBe(1);
    expect(computeReadingProgress({ ...base, scrollY: 2400 })).toBe(1);
  });

  it('clamps negative overscroll and handles short articles fitting in one viewport', () => {
    expect(
      computeReadingProgress({
        scrollY: -40,
        viewportHeight: 800,
        documentHeight: 2400,
        proseBottomDocY: 2000,
      }),
    ).toBe(0);

    expect(
      computeReadingProgress({
        scrollY: 100,
        viewportHeight: 900,
        documentHeight: 800,
        proseBottomDocY: 700,
      }),
    ).toBe(0);
  });
});
