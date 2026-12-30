/** Stops a release that still has gaps, or drafts that visitors aren't told about. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
const read = (f: string) => (existsSync(f) ? readFileSync(f, 'utf8') : '');
const files = ['src/content/home.yaml', 'src/content/other.yaml', ...readdirSync('src/content/projects').map((f) => `src/content/projects/${f}`)];
const drafts = files.filter((f) => /^draft:\s*true/m.test(read(f))), notice = /^draft_notice:\s*true/m.test(read(files[0]!));
const problems = notice ? [] : drafts.map((f) => `${f} is still a draft`);
if (notice && !drafts.length) problems.push('no draft is left, so delete "draft_notice: true" from src/content/home.yaml');
if (notice && drafts.length) console.log(`Publishing as a draft. Every page says so. Still drafts: ${drafts.length} files.`);
const notes = 'src/content/notes';
const networking = existsSync(notes) && readdirSync(notes).some((f) => f.endsWith('.md') && /^subject: "Networking"/m.test(read(`${notes}/${f}`)));
if (networking && /^course:\s*(null|~|''|"")?\s*$/m.test(read(files[0]!))) problems.push('src/content/home.yaml needs the name of the CCNA course, because networking notes are published');
if (problems.length) {
  console.error(`Not ready to publish:\n${problems.map((p) => `  ${p}`).join('\n')}`);
  process.exit(1);
}
