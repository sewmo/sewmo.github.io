import { expect, test } from 'vitest';
import { layout, links } from '../../src/lib/sections.ts';
const h = (t: string) => `<h2 id="${t}">${t}</h2>`;
test('the opening stands before the first heading, and plain sections pair up', () => {
  const { opening, rows } = layout(`<p>Hello</p>${h('a')}<p>1</p>${h('b')}<p>2</p>${h('c')}<p>3</p>`);
  expect(opening).toBe('<p>Hello</p>');
  expect(rows.map((r) => r.map((s) => s.heading))).toEqual([['a', 'b'], ['c']]);
});
test('an aside stands beside its text, and may hold a figure', () => {
  const { rows } = layout(`${h('a')}<p>1</p>\n<aside>\n<p>note</p><figure data-show="scan"></figure>\n</aside>\n<p>2</p>${h('b')}<p>3</p>`);
  expect(rows).toHaveLength(2);
  const [block] = rows[0]![0]!.blocks;
  expect(block).toMatchObject({ side: ['\n<p>note</p>', { show: 'scan', html: '' }] });
  expect(block).toHaveProperty('main', expect.stringMatching(/1[\s\S]*2/));
});
test('figures split a section, and two smaller headings make two columns', () => {
  const { rows } = layout(`${h('a')}<figure data-show="days">\n<p>text</p>\n</figure><p>after</p>${h('b')}<h3>x</h3><p>1</p><h3>y</h3><p>2</p>`);
  expect(rows[0]![0]!.blocks).toMatchObject([{ show: 'days', html: '<p>text</p>' }, { main: '<p>after</p>' }]);
  expect(rows[1]![0]!.blocks).toMatchObject([{ columns: ['<h3>x</h3><p>1</p>', '<h3>y</h3><p>2</p>'] }]);
});
test('links are made, and everything else is shown as written', () => {
  expect(links('a <b> & [c](/d/)')).toBe('a &lt;b&gt; &amp; <a href="/d/">c</a>');
});
