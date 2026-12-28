import { unified } from '@astrojs/markdown-remark';
import { defineConfig } from 'astro/config';

/** Side notes are remarks. Without this, screen readers list each one as a main region of the page. */
const sideNotes = () => (tree) => {
  // HTML written inside Markdown is still plain text at this point.
  for (const node of tree.children) if (node.type === 'raw') node.value = node.value.replace('<aside>', '<aside role="note">');
};

/** Wide tables scroll inside the page instead of stretching it. */
const scrollTables = () => (tree) => {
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
    processor: unified({ rehypePlugins: [scrollTables, sideNotes], smartypants: { dashes: false, ellipses: false, backticks: false } }),
  },
  devToolbar: { enabled: false },
});
