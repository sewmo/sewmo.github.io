import { expect, test } from 'vitest';
import { address, addresses, convert, refuse } from '../../scripts/convert.ts';
const base = 'http://wiki.test:6875';
const page = (html: string, more = {}) => ({ id: 1, name: '7. IPv4 Addressing', slug: '7-ipv4-addressing', html, updated_at: '2026-12-01T10:00:00Z', priority: 3, book: 'computer-networking', ...more });
const body = (html: string, links = new Map<string, string>()) => convert(page(html), links, base).text.split('---\n').slice(2).join('---\n').trim();

test('writes title, subject, order and date', () => {
  const { text, file } = convert(page('<p>Hi</p>'), new Map(), base);
  expect(file).toBe('ipv4-addressing.md');
  expect(text).toContain('title: "IPv4 Addressing"\nsubject: "Networking"\norder: 7\nupdated: 2026-12-01');
});
test('the number leaves the address, but a name made of one stays', () => {
  expect(address('10-ipv4-header')).toBe('ipv4-header');
  expect(address('8021q')).toBe('8021q');
});
test('two pages with the same name get different addresses', () => {
  const a = addresses([{ slug: 'docker', book: 'linux' }, { slug: 'docker', book: 'system-administration' }, { slug: 'cron', book: 'linux' }]);
  expect([...a.values()]).toEqual(['docker-linux', 'docker-system-administration', 'cron']);
});
test('pictures go, and sentences about them are reported', () => {
  const { text, warnings } = convert(page('<p>As the diagram shows, it works.</p><p><a href="/uploads/x.png"><img src="/uploads/x.png"></a></p>'), new Map(), base);
  expect(text).not.toMatch(/uploads|!\[/);
  expect(warnings.join('\n')).toMatch(/1 picture left out[\s\S]*As the diagram shows/);
});
test('Mermaid diagrams go', () => expect(body('<pre><code>flowchart LR\nA["Router"] --> B</code></pre><p>Text</p>')).toBe('Text'));
test('links into the wiki lead to the published note or become plain text', () => {
  const links = new Map([['linux/page/cron', 'cron']]);
  expect(body(`<p><a href="${base}/books/linux/page/cron">Cron</a> and <a href="${base}/books/x/page/secret">Secret</a></p>`, links)).toBe('[Cron](/notes/cron/) and Secret');
});
test('links to machines at home and unsafe links become plain text', () => {
  expect(body('<p><a href="http://192.168.1.5:3000">a</a> <a href="http://nas/">b</a> <a href="javascript:alert(1)">c</a> <a href="https://man7.org/">d</a></p>')).toBe('a b c [d](https://man7.org/)');
});
test('headings start at level 2 and skip nothing', () => expect(body('<h3>A</h3><h5>B</h5><h3>C</h3>')).toBe('## A\n\n### B\n\n## C'));
test('scripts and raw HTML cannot get through', () => {
  const md = body('<script>x()</script><p onclick="x()">&lt;img src=x onerror=x()&gt;</p>');
  expect(md).not.toContain('x()</script>');
  expect(md).toMatch(/\\<img/);
});
test('an indented paragraph stays recognisable as a quotation', () => {
  expect(body('<p>From a book:</p><p style="padding-left:40px;">Not my words.</p><p style="padding-left:0px">Mine.</p>')).toBe('From a book:\n\n> Not my words.\n\nMine.');
});
test('keeps tables and code', () => {
  expect(body('<table><tr><th>A</th></tr><tr><td>1</td></tr></table>')).toMatch(/\| A \|/);
  expect(body('<pre><code class="language-bash">ls -l</code></pre>')).toBe('```bash\nls -l\n```');
});
test('refuses pages that must stay private', () => {
  for (const slug of ['8-quiz', 'claude-suggestions', 'server-document', 'physical-topology']) expect(refuse({ slug, book: 'linux' }), slug).toBeTruthy();
  expect(refuse({ slug: 'anything', book: 'workouts' })).toBeTruthy();
  expect(refuse({ slug: 'cron', book: 'linux' })).toBeUndefined();
});
