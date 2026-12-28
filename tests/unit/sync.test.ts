import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, expect, test } from 'vitest';
import { sync } from '../../scripts/notes.ts';
const base = 'http://wiki.test', deny = ['10.20.30.'];
let folder: string;
beforeEach(() => { folder = mkdtempSync(join(tmpdir(), 'notes-')); });
const page = (id: number, slug: string, html = '<p>Text</p>', more = {}) => ({ id, name: slug, slug, html, updated_at: '2026-12-01T00:00:00Z', priority: id, book_id: 1, draft: false, tags: [{ name: 'public', value: '' }], ...more });
const wiki = (...pages: ReturnType<typeof page>[]) => async (path: string) => {
  if (path.startsWith('/api/search')) return { data: pages.map((p) => ({ id: p.id, type: 'page' })), total: pages.length };
  if (path.startsWith('/api/books')) return { data: [{ id: 1, slug: 'linux' }, { id: 2, slug: 'workouts' }] };
  return pages.find((p) => path.endsWith(`/${p.id}`));
};

test('adds, leaves alone, changes and removes', async () => {
  expect(await sync(wiki(page(1, 'cron'), page(2, 'swap')), base, folder, deny)).toMatchObject({ added: ['cron', 'swap'] });
  expect(await sync(wiki(page(1, 'cron'), page(2, 'swap')), base, folder, deny)).toMatchObject({ same: 2, added: [], changed: [] });
  expect(await sync(wiki(page(1, 'cron', '<p>New</p>')), base, folder, deny)).toMatchObject({ changed: ['cron'], removed: ['swap'] });
  expect(readdirSync(folder)).toEqual(['cron.md']);
});
test('a page without the tag stays private, even if the search returns it', async () => {
  await sync(wiki(page(1, 'cron', undefined, { tags: [] }), page(2, 'swap', undefined, { tags: [{ name: 'public', value: 'no' }] }), page(3, 'draft', undefined, { draft: true })), base, folder, deny);
  expect(readdirSync(folder)).toEqual([]);
});
test('a page with a real address is held back, and links to it are removed', async () => {
  const r = await sync(wiki(page(1, 'cron', '<p>See <a href="/books/linux/page/net">net</a></p>'), page(2, 'net', '<p>10.20.30.4</p>')), base, folder, deny);
  expect(r.held).toEqual(['net: contains entry 1 of .leak-denylist']);
  expect(readdirSync(folder)).toEqual(['cron.md']);
  expect(readFileSync(join(folder, 'cron.md'), 'utf8')).toContain('See net');
});
test('a published page that becomes private information is taken down', async () => {
  await sync(wiki(page(1, 'net')), base, folder, deny);
  expect(await sync(wiki(page(1, 'net', '<p>10.20.30.4</p>')), base, folder, deny)).toMatchObject({ removed: ['net'] });
  expect(readdirSync(folder)).toEqual([]);
});
test('other books are refused', async () => expect((await sync(wiki(page(1, 'legs', undefined, { book_id: 2 })), base, folder, deny)).held).toHaveLength(1));
test('nothing changes without a denylist, on a failed request, on a clash, or in a dry run', async () => {
  writeFileSync(join(folder, 'old.md'), 'x');
  await expect(sync(wiki(page(1, 'cron')), base, folder, [])).rejects.toThrow('.leak-denylist');
  await expect(sync(async () => { throw new Error('offline'); }, base, folder, deny)).rejects.toThrow('offline');
  await expect(sync(wiki(page(1, '1-cron'), page(2, '2-cron')), base, folder, deny)).rejects.toThrow('same address');
  await sync(wiki(page(1, 'cron')), base, folder, deny, true);
  expect(readdirSync(folder)).toEqual(['old.md']);
});
