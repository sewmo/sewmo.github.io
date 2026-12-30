import { unified } from '@astrojs/markdown-remark';
import { defineConfig } from 'astro/config';

/** Wide tables in notes scroll inside the page instead of stretching it. The project pages lay theirs out themselves. */
const scrollTables = () => (tree, file) => {
  if (!file.path?.includes('/notes/')) return;
  let count = 0;
  // An empty corner above the row names isn't a heading.
  const corners = (node) => { for (const c of node.children ?? []) { if (c.tagName === 'th' && !c.children.length) c.tagName = 'td'; corners(c); } };
  tree.children = tree.children.map((node) => {
    if (node.tagName !== 'table') return node;
    corners(node);
    return { type: 'element', tagName: 'div', children: [node], properties: { className: ['scroll'], tabIndex: 0, role: 'region', ariaLabel: `Table ${++count}` } };
  });
};

export default defineConfig({
  site: 'https://sewmo.github.io',
  trailingSlash: 'always',
  markdown: {
    shikiConfig: { theme: 'github-light-high-contrast' },
    // Quotes are curled. Hyphens stay, because command options contain them.
    processor: unified({ rehypePlugins: [scrollTables], smartypants: { dashes: false, ellipses: false, backticks: false } }),
  },
  devToolbar: { enabled: false },
});
