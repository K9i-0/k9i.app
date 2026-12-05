import { visit } from 'unist-util-visit';

// Wraps tables so a wide table scrolls on its own instead of the page, and
// opens links to other sites in a new tab.
export function rehypeArticle() {
  return (tree) => {
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName === 'table' && parent && index != null) {
        if (parent.properties?.className?.includes?.('table-scroll')) {
          return;
        }
        parent.children[index] = {
          type: 'element',
          tagName: 'div',
          properties: { className: ['table-scroll'], tabIndex: 0 },
          children: [node],
        };
        return;
      }
      if (node.tagName === 'a' && /^https?:\/\//.test(String(node.properties?.href ?? ''))) {
        node.properties.target ??= '_blank';
        node.properties.rel ??= ['noopener', 'noreferrer'];
      }
    });
  };
}
