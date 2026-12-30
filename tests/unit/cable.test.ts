import { expect, test } from 'vitest';
import { trace, twist } from '../../src/lib/cable.ts';
test('a traced line is walked evenly and points sideways', () => {
  const l = trace([[0, 0], [0, 100], [50, 100]]);
  expect(l.length).toBe(150);
  expect(l.at(50).p).toEqual([0, 50]);
  expect(l.at(125).p).toEqual([25, 100]);
  expect(l.at(10).p).toEqual([0, 10]);
  expect(l.at(50).n[0]).toBe(1);
});
const down = trace([[0, 0], [0, 300]]);
test('a pair has a solid and a white wire, and shows copper only at an open end', () => {
  const o = { pair: 'blue' as const, ground: '#fff' };
  expect(twist(down, o)).toContain('#1F5FA8');
  expect(twist(down, o)).not.toContain('#B87333');
  expect(twist(down, { ...o, ends: 14 })).toContain('#B87333');
  expect(twist(down, { ...o, ends: 14 })).not.toMatch(/NaN|undefined/);
});
