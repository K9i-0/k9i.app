// Embeds stay inert until they are needed: videos and demos load on click,
// and the X and Mermaid scripts load only on pages that use them.

function iframe(src: string, title: string, allow: string): HTMLIFrameElement {
  const frame = document.createElement('iframe');
  frame.src = src;
  frame.title = title;
  frame.allow = allow;
  frame.allowFullscreen = true;
  frame.loading = 'lazy';
  return frame;
}

for (const embed of document.querySelectorAll<HTMLElement>('.embed-youtube')) {
  embed.querySelector('button')?.addEventListener('click', () => {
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
  embed.querySelector('button')?.addEventListener('click', () => {
    embed.classList.add('is-running');
    embed.querySelector('button')!.replaceWith(
      iframe(embed.dataset.demoSrc!, 'デモ', 'clipboard-write; fullscreen'),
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
    const label = button.querySelector('.share-copy-label');
    if (label) label.textContent = 'コピーしました';
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      button.classList.remove('is-copied');
      if (label) label.textContent = 'URL をコピー';
    }, 2000);
  });
}

export {};
