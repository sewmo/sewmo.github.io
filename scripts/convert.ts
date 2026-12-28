/** Turns a BookStack page into Markdown that is fit to publish. */
import type { Element, Nodes, Root } from 'hast';
import { toString } from 'hast-util-to-string';
import rehypeParse from 'rehype-parse';
import rehypeRemark from 'rehype-remark';
import remarkGfm from 'remark-gfm';
import remarkStringify from 'remark-stringify';
import { unified } from 'unified';

export interface Page { id: number; name: string; slug: string; html: string; updated_at: string; priority: number; book: string }
export interface Note { file: string; text: string; title: string; warnings: string[] }

export const subjects: Record<string, string> = {
  'computer-networking': 'Networking', linux: 'Linux', 'system-administration': 'System administration',
  'operating-systems': 'Operating systems', 'computer-hardware-architecture': 'Hardware',
};
/** Never published, even with the tag: course quizzes, pages by AI, and real details of the homelab. */
const never = [/(^|-)quiz(-|$)/, /^claude-suggestions$/, /^server-document$/, /^physical-topology$/];

export function refuse(page: Pick<Page, 'slug' | 'book'>): string | undefined {
  if (!(page.book in subjects)) return `its book (${page.book}) is not one the website uses`;
  if (never.some((p) => p.test(page.slug))) return 'it is on the list of pages that are never published';
}

/** "7-ipv4-addressing-1" is chapter 7 of a course. The number sorts the page and stays out of the address. */
export const address = (slug: string) => slug.replace(/^\d+-(?=.)/, '');
export const key = (page: Pick<Page, 'slug' | 'book'>) => `${page.book}/page/${page.slug}`;

/** The address of every page. Two pages with the same name also get the name of their book. */
export function addresses(pages: Pick<Page, 'slug' | 'book'>[]): Map<string, string> {
  const same = (p: Pick<Page, 'slug'>) => pages.filter((q) => address(q.slug) === address(p.slug)).length > 1;
  return new Map(pages.map((p) => [key(p), same(p) ? `${address(p.slug)}-${p.book}` : address(p.slug)]));
}
const heading = (title: string) => title.replace(/^\d+\.\s+/, '');

const isElement = (n: Nodes): n is Element => n.type === 'element';
const mentionsPicture = /\b(image|picture|diagram|figure|illustrat\w+|screenshot|topology)\b/i;

export function convert(page: Page, published: Map<string, string>, base: string): Note {
  const warnings: string[] = [];
  let images = 0, diagrams = 0;
  const home = new URL(base).host;

  const clean = () => (tree: Root) => {
    const levels: number[] = [];
    const walk = (node: Root | Element) => {
      node.children = (node.children as Nodes[]).flatMap((child): Nodes[] => {
        if (child.type === 'comment') return [];
        if (!isElement(child)) return [child];
        const name = child.tagName;
        if (['img', 'picture', 'svg', 'iframe', 'video', 'audio', 'object', 'embed'].includes(name) || 'drawioDiagram' in child.properties) { images++; return []; }
        if (['script', 'style', 'form', 'input'].includes(name)) return [];
        if (name === 'pre' && /^\s*(flowchart|graph (TD|LR|TB|RL|BT)|sequenceDiagram)\b/.test(toString(child))) { diagrams++; return []; }
        walk(child);
        if (name === 'a') {
          const href = String(child.properties.href ?? '');
          const url = URL.canParse(href, base) ? new URL(href, base) : undefined;
          if (!url) return child.children;
          if (url.host === home) {
            const target = published.get(url.pathname.replace(/^.*\/books\//, ''));
            if (!target) return child.children;
            child.properties = { href: `/notes/${target}/` };
          } else if (!/^(https?|mailto):$/.test(url.protocol) || !url.hostname.includes('.') || /^[\d.]+$/.test(url.hostname)) return child.children;
        }
        // Callouts, and indented paragraphs, which is how the wiki marks quotations.
        if (name === 'p' && toString(child).trim() && (/callout/.test(String(child.properties.className ?? '')) || /padding-left:\s*[1-9]/.test(String(child.properties.style ?? '')))) return [{ type: 'element', tagName: 'blockquote', properties: {}, children: [{ ...child, properties: {} }] }];
        if (/^h[1-6]$/.test(name)) { if (!toString(child).trim()) return []; levels.push(Number(name[1])); }
        // what is left of a paragraph that only held a picture
        if (['p', 'figure', 'a', 'strong', 'em', 'span'].includes(name) && !toString(child).replace(/\u00a0/g, ' ').trim() && !child.children.some((c) => isElement(c) && c.tagName !== 'br')) return [];
        return [child];
      }) as typeof node.children;
    };
    walk(tree);
    // the page title is the h1, and no level may be skipped
    const used = [...new Set(levels)].sort();
    const level = (node: Root | Element) => {
      for (const c of node.children) if (isElement(c as Nodes)) { const e = c as Element; if (/^h[1-6]$/.test(e.tagName)) e.tagName = `h${Math.min(2 + used.indexOf(Number(e.tagName[1])), 6)}`; level(e); }
    };
    level(tree);
    let previous = 1;
    const smooth = (node: Root | Element) => {
      for (const c of node.children) if (isElement(c as Nodes)) { const e = c as Element; if (/^h[1-6]$/.test(e.tagName)) { previous = Math.min(Number(e.tagName[1]), previous + 1); e.tagName = `h${previous}`; } smooth(e); }
    };
    smooth(tree);
  };

  const body = String(unified().use(rehypeParse, { fragment: true }).use(clean).use(rehypeRemark).use(remarkGfm)
    .use(remarkStringify, { bullet: '-', rule: '-', fences: true }).processSync(page.html)).trim();

  if (images) {
    const hints = body.split('\n').filter((l) => mentionsPicture.test(l)).flatMap((l) => l.split(/(?<=[.:!?])\s+/).filter((s) => mentionsPicture.test(s)));
    warnings.push(`${images} ${images === 1 ? 'picture' : 'pictures'} left out.${hints.length ? ' These sentences may need one:' : ''}`, ...hints.map((h) => `  "${h.slice(0, 140)}"`));
  }
  if (diagrams) warnings.push(`${diagrams} Mermaid ${diagrams === 1 ? 'diagram' : 'diagrams'} left out.`);
  if (body.split(/\s+/).length < 60) warnings.push('Very short. Is it ready to be read by an employer?');

  const title = heading(page.name.trim()), order = Number(page.slug.match(/^(\d+)-/)?.[1] ?? page.priority);
  const top = { title, subject: subjects[page.book], order, updated: page.updated_at.slice(0, 10), page: page.id };
  const front = Object.entries(top).map(([k, v]) => `${k}: ${k === 'updated' ? v : JSON.stringify(v)}`).join('\n');
  return { file: `${published.get(key(page)) ?? address(page.slug)}.md`, title, warnings, text: `---\n${front}\n---\n\n${body}\n` };
}
