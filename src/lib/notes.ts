import type { CollectionEntry } from 'astro:content';
type Note = CollectionEntry<'notes'>;
const order = ['Networking', 'Linux', 'System administration'];
const rank = (s: string) => (order.indexOf(s) + 1 || 99);

/** Notes under their subject, in the order of the wiki. */
export function bySubject(notes: Note[]): [string, Note[]][] {
  const sorted = [...notes].sort((a, b) => a.data.order - b.data.order || a.data.title.localeCompare(b.data.title));
  return [...Map.groupBy(sorted, (n) => n.data.subject)].sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b));
}
export const day = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
