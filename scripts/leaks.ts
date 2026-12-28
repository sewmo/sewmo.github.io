/**
 * Finds private details in text. The real ones are listed in .leak-denylist, which Git ignores.
 * A line that starts with ! is allowed, such as a textbook address inside a real range.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const always: [RegExp, string][] = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'private key'],
  [/discord(?:app)?\.com\/api\/webhooks\/\d+/i, 'Discord webhook'],
  [/\bgh[pousr]_[A-Za-z0-9]{30,}/, 'GitHub token'],
];
const entities: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&#x27;': "'", '&nbsp;': ' ' };
/** Undoes what publishing does to text, so that a detail is found however it is written. */
const plain = (text: string) =>
  text.replace(/&(?:amp|lt|gt|quot|nbsp|#39|#x27);/g, (e) => entities[e]!).replace(/\[\.\]/g, '.').replace(/\\([\\_*.[\]-])/g, '$1').replace(/\s+/g, ' ').toLowerCase();

export function readDenylist(file = '.leak-denylist'): string[] {
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
}

/** Says what was found, by its line in the denylist, so that the message itself repeats nothing private. */
export function findLeaks(text: string, denylist: string[]): string[] {
  const found = always.filter(([p]) => p.test(text)).map(([, what]) => what);
  // As written, and with tags and Markdown marks removed.
  const escape = (s: string) => plain(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const allowed = denylist.filter((e) => e.startsWith('!')).map((e) => new RegExp(`(?<![a-z0-9.])${escape(e.slice(1))}(?![a-z0-9]|\\.\\d)`, 'g'));
  const versions = [text, text.replace(/<[^>\n]*>/g, ''), text.replace(/[*_`]/g, '')].map((v) => allowed.reduce((s, a) => s.replace(a, ' '), plain(v)));
  denylist.forEach((entry, i) => {
    if (entry.startsWith('!')) return;
    const body = escape(entry);
    const pattern = new RegExp(`${/^[a-z0-9]/i.test(entry) ? '(?<![a-z0-9])' : ''}${body}${/[a-z0-9]$/i.test(entry) ? '(?![a-z0-9])' : ''}`);
    if (versions.some((v) => pattern.test(v))) found.push(`entry ${i + 1} of .leak-denylist`);
  });
  return found;
}

if (import.meta.main) {
  const denylist = readDenylist();
  if (!denylist.length) console.log('There is no .leak-denylist here, so only keys and tokens are checked.');
  const built = existsSync('dist') ? readdirSync('dist', { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name)) : [];
  // The repository is public too, so everything Git knows or would add is checked, except the tests of this file.
  const source = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { encoding: 'utf8' }).split('\0').filter((f) => f && f !== 'tests/unit/leaks.test.ts' && existsSync(f));
  const files = [...new Set([...built, ...source])].filter((f) => !/\.(woff2?|png)$/.test(f));
  const leaks = files.flatMap((f) => findLeaks(readFileSync(f, 'utf8'), denylist).map((what) => `  ${f}: ${what}`));
  if (leaks.length) {
    console.error(`Private details found. Don't publish this.\n${leaks.join('\n')}`);
    process.exit(1);
  }
  console.log(`Leak check: ${files.length} files, nothing private found.`);
}
