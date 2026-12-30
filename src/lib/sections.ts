/**
 * Turns the text of a project into the layout of its page. The rules, so that the text can stay plain Markdown:
 * - What stands before the first "## " is the opening.
 * - <aside> stands on the right of the text in its section.
 * - <figure data-show="name"> is replaced by the figure of that name, with what's inside as its text.
 * - A section with exactly two "### " puts them side by side.
 * - Two sections in a row with nothing but text stand side by side.
 */
export interface Figure { show: string; html: string }
export type Part = string | Figure;
export interface Text { main: string; side: Part[]; columns: string[] }
export interface Section { id: string; heading: string; blocks: (Text | Figure)[] }

const figure = '<figure data-show="([\\w-]+)">([\\s\\S]*?)</figure>';
const parts = (html: string): Part[] => {
  const out: Part[] = [];
  let last = 0;
  for (const m of html.matchAll(new RegExp(figure, 'g'))) {
    out.push(html.slice(last, m.index), { show: m[1]!, html: m[2]!.trim() });
    last = m.index + m[0].length;
  }
  return [...out, html.slice(last)].filter((p) => typeof p !== 'string' || p.trim());
};

function read(chunk: string): Section {
  const [, attributes = '', heading = ''] = chunk.match(/^<h2([^>]*)>([\s\S]*?)<\/h2>/)!, blocks: Section['blocks'] = [];
  const text = () => {
    const now = blocks.at(-1);
    if (now && 'main' in now) return now;
    const fresh: Text = { main: '', side: [], columns: [] };
    blocks.push(fresh);
    return fresh;
  };
  const body = chunk.slice(chunk.indexOf('</h2>') + 5);
  // An <aside> may hold a figure, so it's looked for first.
  for (const piece of body.split(/(<aside[^>]*>[\s\S]*?<\/aside>)/)) {
    if (piece.startsWith('<aside')) { text().side.push(...parts(piece.replace(/^<aside[^>]*>|<\/aside>$/g, ''))); continue; }
    for (const part of parts(piece)) if (typeof part === 'string') text().main += part; else blocks.push(part);
  }
  for (const b of blocks) {
    if (!('main' in b) || b.side.length) continue;
    const columns = b.main.split(/(?=<h3[ >])/).filter((c) => c.trim());
    if (columns.length === 2 && columns.every((c) => c.startsWith('<h3'))) b.columns = columns;
  }
  return { id: attributes.match(/id="([^"]*)"/)?.[1] ?? '', heading, blocks };
}

const plain = ({ blocks: [b, more] }: Section) => !!b && !more && 'main' in b && !b.side.length && !b.columns.length && !b.main.includes('<table');

/** The opening, and the rows of the page. A row holds one section, or two that stand side by side. */
export function layout(html: string): { opening: string; rows: Section[][] } {
  const first = html.search(/<h2[ >]/), start = first < 0 ? html.length : first, rows: Section[][] = [];
  const opening = html.slice(0, start), chunks = html.slice(start).split(/(?=<h2[ >])/).filter(Boolean);
  for (const section of chunks.map(read)) {
    const last = rows.at(-1);
    if (last?.length === 1 && plain(last[0]!) && plain(section)) last.push(section); else rows.push([section]);
  }
  return { opening, rows };
}

/** Turns [text](address) into a link. The rest is shown exactly as written. */
export function links(text: string): string {
  const safe = text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
  return safe.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');
}
