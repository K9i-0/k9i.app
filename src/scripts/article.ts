// Embeds stay inert until they are needed: videos and demos load on click,
// and the X and Mermaid scripts load only on pages that use them.

import {
  computeReadingProgress,
  resolveReadingHeader,
  type HeadingPosition,
} from '../lib/reading-header';

function initReadingHeader(): void {
  const header = document.querySelector<HTMLElement>('.site-header[data-reading-header]');
  const defaultBar = header?.querySelector<HTMLElement>('.site-header-default');
  const readingBar = header?.querySelector<HTMLElement>('.site-header-reading');
  const h2Link = readingBar?.querySelector<HTMLAnchorElement>('.reading-h2');
  const h3Link = readingBar?.querySelector<HTMLAnchorElement>('.reading-h3');
  const progressBar = header?.querySelector<HTMLElement>('.reading-progress-bar');
  const prose = document.querySelector<HTMLElement>('.prose');

  if (!header || !defaultBar || !readingBar || !h2Link || !h3Link || !progressBar || !prose) {
    return;
  }

  const headingElements = Array.from(prose.querySelectorAll<HTMLHeadingElement>('h2[id], h3[id]'));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  let prevActive = false;
  let prevH2Id = '';
  let prevH3Id = '';
  let prevProgress = '';
  let rafId = 0;

  const update = () => {
    rafId = 0;

    const headerBottom = header.getBoundingClientRect().bottom;
    const headings: HeadingPosition[] = [];
    for (const el of headingElements) {
      if (el.getClientRects().length === 0) continue;
      headings.push({
        id: el.id,
        text: el.textContent?.trim() ?? '',
        depth: el.tagName === 'H2' ? 2 : 3,
        top: el.getBoundingClientRect().top,
      });
    }

    const state = resolveReadingHeader(headings, headerBottom);

    if (state.active !== prevActive) {
      prevActive = state.active;
      header.classList.toggle('is-reading', state.active);
      defaultBar.inert = state.active;
      defaultBar.setAttribute('aria-hidden', String(state.active));
      readingBar.inert = !state.active;
      readingBar.setAttribute('aria-hidden', String(!state.active));
    }

    if (state.active && state.h2) {
      if (state.h2.id !== prevH2Id) {
        prevH2Id = state.h2.id;
        h2Link.textContent = state.h2.text;
        h2Link.href = `#${state.h2.id}`;
      }

      const nextH3Id = state.h3?.id ?? '';
      if (nextH3Id !== prevH3Id) {
        prevH3Id = nextH3Id;
        if (state.h3) {
          h3Link.textContent = state.h3.text;
          h3Link.href = `#${state.h3.id}`;
          h3Link.hidden = false;
          readingBar.classList.add('has-h3');
        } else {
          h3Link.textContent = '';
          h3Link.hidden = true;
          readingBar.classList.remove('has-h3');
        }
      }
    }

    const proseBottomDocY = window.scrollY + prose.getBoundingClientRect().bottom;
    const progress = computeReadingProgress({
      scrollY: window.scrollY,
      viewportHeight: window.innerHeight,
      documentHeight: document.documentElement.scrollHeight,
      proseBottomDocY,
    });
    const formatted = progress.toFixed(4);
    if (formatted !== prevProgress) {
      prevProgress = formatted;
      progressBar.style.setProperty('--reading-progress', formatted);
    }
  };

  const scheduleUpdate = () => {
    if (rafId !== 0) return;
    rafId = window.requestAnimationFrame(update);
  };

  const handleHeadingClick = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    const link = event.currentTarget as HTMLAnchorElement;
    const id = link.getAttribute('href')?.slice(1);
    if (!id) return;
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({
      behavior: reducedMotion.matches ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  h2Link.addEventListener('click', handleHeadingClick);
  h3Link.addEventListener('click', handleHeadingClick);
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate, { passive: true });
  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(scheduleUpdate);
    observer.observe(prose);
  }

  update();
}

initReadingHeader();

function iframe(src: string, title: string, allow: string): HTMLIFrameElement {
  const frame = document.createElement('iframe');
  frame.src = src;
  frame.title = title;
  frame.allow = allow;
  frame.allowFullscreen = true;
  frame.loading = 'lazy';
  return frame;
}

const article = document.querySelector<HTMLElement>('article.post');
const embedYoutubePlay = article?.dataset.embedYoutubePlay;
const embedDemoLaunch = article?.dataset.embedDemoLaunch;
const embedDemoNote = article?.dataset.embedDemoNote;
const embedDemoOpen = article?.dataset.embedDemoOpen;
const embedDemoTitle = article?.dataset.embedDemoTitle ?? 'Demo';

for (const embed of document.querySelectorAll<HTMLElement>('.embed-youtube')) {
  const button = embed.querySelector('button');
  if (button && embedYoutubePlay) {
    button.setAttribute('aria-label', embedYoutubePlay);
  }
  button?.addEventListener('click', () => {
    const id = embed.dataset.youtubeId!;
    embed.replaceChildren(
      iframe(
        `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`,
        'YouTube',
        'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture',
      ),
    );
  });
}

for (const embed of document.querySelectorAll<HTMLElement>('.embed-demo')) {
  if (embedDemoLaunch) {
    const label = embed.querySelector('.embed-demo-label');
    if (label) label.textContent = embedDemoLaunch;
  }
  if (embedDemoNote) {
    const note = embed.querySelector('.embed-demo-note');
    if (note) note.textContent = embedDemoNote;
  }
  if (embedDemoOpen) {
    const open = embed.querySelector('.embed-demo-open');
    if (open) open.textContent = embedDemoOpen;
  }
  embed.querySelector('button')?.addEventListener('click', () => {
    embed.classList.add('is-running');
    embed.querySelector('button')!.replaceWith(
      iframe(embed.dataset.demoSrc!, embedDemoTitle, 'clipboard-write; fullscreen'),
    );
  });
}

if (document.querySelector('.twitter-tweet')) {
  const dark = matchMedia('(prefers-color-scheme: dark)').matches;
  for (const tweet of document.querySelectorAll<HTMLElement>('.twitter-tweet')) {
    tweet.dataset.theme = dark ? 'dark' : 'light';
  }
  const script = document.createElement('script');
  script.src = 'https://platform.twitter.com/widgets.js';
  script.async = true;
  document.head.append(script);
}

const diagrams = document.querySelectorAll<HTMLElement>('pre > code.language-mermaid');
if (diagrams.length > 0) {
  const { default: mermaid } = await import('mermaid');
  const dark = matchMedia('(prefers-color-scheme: dark)').matches;
  mermaid.initialize({
    startOnLoad: false,
    theme: dark ? 'dark' : 'default',
    // The default chart colours are too pale to tell lines apart.
    themeVariables: {
      xyChart: { plotColorPalette: '#e5484d,#2f6fed,#12a594,#f59e0b,#8e4ec6' },
    },
  });
  let count = 0;
  for (const code of diagrams) {
    const pre = code.parentElement!;
    try {
      const { svg } = await mermaid.render(`mermaid-${count++}`, code.textContent ?? '');
      const figure = document.createElement('div');
      figure.className = 'mermaid-diagram';
      figure.innerHTML = svg;
      pre.replaceWith(figure);
    } catch (error) {
      // Leave the source visible when a diagram fails to parse.
      console.error('mermaid', error);
    }
  }
}

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-copy-url]')) {
  let timer: number | undefined;
  const label = button.querySelector('.share-copy-label');
  const defaultLabel = button.dataset.copyLabel ?? label?.textContent ?? '';
  const copiedLabel = button.dataset.copiedLabel ?? defaultLabel;
  button.addEventListener('click', async () => {
    const url = button.dataset.copyUrl ?? location.href;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const input = document.createElement('input');
      input.value = url;
      document.body.append(input);
      input.select();
      document.execCommand('copy');
      input.remove();
    }
    button.classList.add('is-copied');
    if (label && copiedLabel) label.textContent = copiedLabel;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      button.classList.remove('is-copied');
      if (label && defaultLabel) label.textContent = defaultLabel;
    }, 2000);
  });
}

export {};
