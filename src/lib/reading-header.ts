export interface HeadingPosition {
  id: string;
  text: string;
  depth: 2 | 3;
  /** Viewport-relative top coordinate (e.g. from getBoundingClientRect().top). */
  top: number;
}

export interface ReadingHeading {
  id: string;
  text: string;
}

export interface ReadingHeaderState {
  active: boolean;
  h2: ReadingHeading | null;
  h3: ReadingHeading | null;
}

/**
 * Resolve which chapter (h2) and section (h3) should appear in the sticky
 * reading header based on heading positions relative to the viewport.
 *
 * The reading header activates only after the first h2 reaches the bottom of
 * the site header so the initial h2 isn't shown twice. Once active, subsequent
 * heading switches use a slightly lower threshold (`headerBottom + switchMargin`)
 * matching `scroll-padding-top` so anchor jumps immediately reflect the target
 * heading instead of the previous one.
 */
export function resolveReadingHeader(
  headings: readonly HeadingPosition[],
  headerBottom: number,
  switchMargin = 24,
): ReadingHeaderState {
  const firstH2Index = headings.findIndex((heading) => heading.depth === 2);
  if (firstH2Index === -1) {
    return { active: false, h2: null, h3: null };
  }

  const firstH2 = headings[firstH2Index];
  if (firstH2.top > headerBottom) {
    return { active: false, h2: null, h3: null };
  }

  const threshold = headerBottom + switchMargin;
  let currentH2: ReadingHeading = { id: firstH2.id, text: firstH2.text };
  let currentH3: ReadingHeading | null = null;

  for (let i = firstH2Index + 1; i < headings.length; i += 1) {
    const heading = headings[i];
    if (heading.top > threshold) break;
    if (heading.depth === 2) {
      currentH2 = { id: heading.id, text: heading.text };
      currentH3 = null;
    } else {
      currentH3 = { id: heading.id, text: heading.text };
    }
  }

  return { active: true, h2: currentH2, h3: currentH3 };
}

export interface ReadingProgressParams {
  scrollY: number;
  viewportHeight: number;
  documentHeight: number;
  proseBottomDocY: number;
}

/**
 * Compute reading progress in [0, 1] from the top of the page until the end of
 * the article body (`.prose`) enters the viewport.
 */
export function computeReadingProgress({
  scrollY,
  viewportHeight,
  documentHeight,
  proseBottomDocY,
}: ReadingProgressParams): number {
  const maxScroll = Math.min(proseBottomDocY - viewportHeight, documentHeight - viewportHeight);
  if (maxScroll <= 0) return 0;
  return Math.min(1, Math.max(0, scrollY / maxScroll));
}
