import { visit } from 'unist-util-visit';
import { demoHtml } from './embeds.mjs';

// Turns `:::message`, `:::details` and `::demo` into HTML, and puts every other
// directive back as the text the author wrote (so `foo:bar` stays literal).
export function remarkDirectiveBlocks() {
  return (tree, file) => {
    const source = file.data.zennSource ?? String(file.value ?? '');

    visit(tree, (node, index, parent) => {
      if (
        node.type !== 'containerDirective' &&
        node.type !== 'leafDirective' &&
        node.type !== 'textDirective'
      ) {
        return;
      }

      if (node.type === 'containerDirective' && node.name === 'message') {
        const alert = (node.attributes?.class ?? '').split(/\s+/).includes('alert');
        node.data = {
          hName: 'aside',
          hProperties: { className: ['callout', alert ? 'callout-alert' : 'callout-info'] },
        };
        return;
      }

      if (node.type === 'containerDirective' && node.name === 'details') {
        const label = node.children[0];
        if (label?.data?.directiveLabel) {
          label.data = { ...label.data, hName: 'summary' };
        } else {
          node.children.unshift({
            type: 'paragraph',
            data: { hName: 'summary' },
            children: [{ type: 'text', value: '詳細' }],
          });
        }
        const [summary, ...body] = node.children;
        node.children = [
          summary,
          {
            type: 'paragraph',
            data: { hName: 'div', hProperties: { className: ['details-body'] } },
            children: body,
          },
        ];
        node.data = { hName: 'details' };
        return;
      }

      if (node.type === 'leafDirective' && node.name === 'demo' && node.attributes?.src) {
        parent.children[index] = { type: 'html', value: demoHtml(node.attributes.src) };
        return;
      }

      const start = node.position?.start.offset;
      const end = node.position?.end.offset;
      if (parent && start != null && end != null) {
        parent.children[index] = { type: 'text', value: source.slice(start, end) };
      }
    });
  };
}
