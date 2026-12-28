/**
 * Brings the BookStack pages tagged "public" into src/content/notes. Only reads from BookStack.
 * Usage: npm run notes            write the notes
 *        npm run notes -- --dry   only say what would change
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { addresses, convert, key, refuse, type Page } from './convert.ts';
import { findLeaks, readDenylist } from './leaks.ts';

export type Get = (path: string) => Promise<any>;
export interface Report { added: string[]; changed: string[]; removed: string[]; same: number; held: string[]; warnings: string[] }

export async function sync(get: Get, base: string, folder: string, denylist: string[], dry = false): Promise<Report> {
  if (!denylist.length) throw new Error('.leak-denylist is missing or empty. List your real addresses and names there first, one per line.');
  const report: Report = { added: [], changed: [], removed: [], same: 0, held: [], warnings: [] };

  const found: { id: number }[] = [];
  for (let page = 1; ; page++) {
    const { data, total } = await get(`/api/search?query=${encodeURIComponent('[public] {type:page}')}&count=100&page=${page}`);
    found.push(...data.filter((d: any) => d.type === 'page'));
    if (!data.length || page * 100 >= total) break;
  }
  const books = new Map<number, string>((await get('/api/books?count=500')).data.map((b: any) => [b.id, b.slug]));

  const pages: Page[] = [];
  for (const { id } of found) {
    const p = await get(`/api/pages/${id}`);
    // The search is only a hint. The page itself has to carry the tag.
    if (p.draft || !p.tags?.some((t: any) => t.name.toLowerCase() === 'public' && !/^(no|false)$/i.test(t.value ?? ''))) continue;
    const page: Page = { id: p.id, name: p.name, slug: p.slug, html: p.html, updated_at: p.updated_at, priority: p.priority, book: books.get(p.book_id) ?? 'unknown' };
    const reason = refuse(page);
    if (reason) report.held.push(`${p.name}: ${reason}`);
    else pages.push(page);
  }
  const links = addresses(pages);
  const taken = new Map<string, string>();
  for (const p of pages) {
    const a = links.get(key(p))!;
    if (taken.has(a)) throw new Error(`"${p.name}" and "${taken.get(a)}" would get the same address, /notes/${a}/. Rename one of them.`);
    taken.set(a, p.name);
  }

  const notes = pages.map((p) => ({ page: p, note: convert(p, links, base) })).filter(({ page, note }) => {
    const leaks = findLeaks(note.text, denylist);
    if (leaks.length) report.held.push(`${page.name}: contains ${leaks.join(', ')}`);
    return !leaks.length;
  });

  // A link to a page that was held back would lead nowhere.
  const kept = new Map(notes.map(({ page }) => [key(page), links.get(key(page))!]));
  const final = notes.map(({ page }) => convert(page, kept, base));
  const old = existsSync(folder) ? readdirSync(folder).filter((f) => f.endsWith('.md')) : [];
  if (!dry) mkdirSync(folder, { recursive: true });
  for (const note of final) {
    const path = join(folder, note.file), before = old.includes(note.file) ? readFileSync(path, 'utf8') : undefined;
    if (before === note.text) { report.same++; continue; }
    (before === undefined ? report.added : report.changed).push(note.title);
    report.warnings.push(...note.warnings.map((w) => (w.startsWith('  ') ? w : `${note.title}: ${w}`)));
    if (!dry) writeFileSync(path, note.text);
  }
  for (const file of old.filter((f) => !final.some((n) => n.file === f))) {
    report.removed.push(file.replace(/\.md$/, ''));
    if (!dry) rmSync(join(folder, file));
  }
  return report;
}

if (import.meta.main) {
  if (existsSync('.env')) process.loadEnvFile('.env');
  const { BOOKSTACK_URL: url, BOOKSTACK_TOKEN: token } = process.env;
  if (!url || !token) {
    console.error('Copy .env.example to .env, and fill in the address of BookStack and the token of its website user.');
    process.exit(1);
  }
  const get: Get = async (path) => {
    const response = await fetch(new URL(path, url), { headers: { Authorization: `Token ${token}` }, redirect: 'error', signal: AbortSignal.timeout(15_000) });
    if (!response.ok) throw new Error(`BookStack answered ${response.status} for ${path.split('?')[0]}.`);
    return response.json();
  };
  const dry = process.argv.includes('--dry');
  try {
    const r = await sync(get, url, 'src/content/notes', readDenylist(), dry);
    const list = (title: string, items: string[]) => items.length && console.log(`\n${title}\n${items.map((i) => `  ${i}`).join('\n')}`);
    if (dry) console.log('Nothing is written, because of --dry.');
    list('Added', r.added); list('Changed', r.changed); list('Removed', r.removed); list('Held back', r.held); list('Look at these', r.warnings);
    console.log(`\n${r.same} unchanged. ${dry ? '' : 'Check the changes with "git diff" and "npm run dev". They go online when you commit and push.'}`);
    if (r.held.length) process.exitCode = 2;
  } catch (error) {
    console.error(`No notes were changed. ${(error as Error).message}${(error as Error).cause ? ` (${((error as Error).cause as Error).message})` : ''}`);
    process.exit(1);
  }
}
