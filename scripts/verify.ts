/** Runs every check. The ones that don't depend on each other run at the same time. */
import { spawn } from 'node:child_process';
const run = (name: string, command: string) => new Promise<boolean>((done) => {
  const start = Date.now(), out: string[] = [], child = spawn(command, { shell: true });
  for (const s of [child.stdout, child.stderr]) s.on('data', (d) => out.push(String(d)));
  child.on('close', (code) => { console.log(`${code ? 'FAILED' : 'ok    '} ${name} (${((Date.now() - start) / 1000).toFixed(0)}s)${code ? `\n${out.join('')}` : ''}`); done(!code); });
});
const units = run('unit tests', 'npm test -s');
// These three share Astro's cache, so they take turns.
const types = await run('types', 'npm run -s check');
const browsers = await run('browser tests', 'npm run -s test:e2e');
const build = await run('build and leaks', 'npm run -s draft && npm run -s leaks');
process.exit([await units, types, browsers, build].every(Boolean) ? 0 : 1);
