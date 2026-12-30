import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, test } from 'vitest';
const release = (home: string, project: string, note = '', other = '') => {
  const cwd = mkdtempSync(join(tmpdir(), 'release-'));
  for (const d of ['projects', 'notes']) mkdirSync(join(cwd, 'src/content', d), { recursive: true });
  writeFileSync(join(cwd, 'src/content/home.yaml'), home);
  writeFileSync(join(cwd, 'src/content/projects/a.md'), project);
  if (other) writeFileSync(join(cwd, 'src/content/other.yaml'), other);
  if (note) writeFileSync(join(cwd, 'src/content/notes/n.md'), note);
  return spawnSync('node', [resolve('scripts/release-check.ts')], { cwd }).status;
};
const finished = '---\ntitle: a\n---\n', draft = '---\ndraft: true\n---\n';
test('drafts are only published with the notice, and the notice only with drafts', () => {
  expect(release('course: x\n', finished)).toBe(0);
  expect(release('course: x\n', draft)).toBe(1);
  expect(release('draft: true\ncourse: x\n', finished)).toBe(1);
  expect(release('draft_notice: true\ncourse: x\n', draft)).toBe(0);
  expect(release('draft_notice: true\ncourse: x\n', finished)).toBe(1);
});
test('the page with the other projects counts as a draft too', () => {
  expect(release('course: x\n', finished, '', 'draft: true\n')).toBe(1);
  expect(release('draft_notice: true\ncourse: x\n', finished, '', 'draft: true\n')).toBe(0);
});
test('networking notes need the course credit', () => {
  const note = '---\nsubject: "Networking"\n---\n';
  expect(release('course: null\n', finished, note)).toBe(1);
  expect(release('course: x\n', finished, note)).toBe(0);
});
