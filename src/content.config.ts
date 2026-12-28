import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const pair = z.enum(['blue', 'orange', 'green', 'brown']);
/** Text that Claude drafted keeps `draft: true` until its owner has rewritten it. The release build stops at drafts. */
const draft = z.boolean().default(false);
const link = z.object({ text: z.string(), href: z.string() });

export const collections = {
  home: defineCollection({
    loader: glob({ pattern: 'home.yaml', base: './src/content' }),
    schema: z.object({
      draft, draft_notice: z.boolean().default(false), lead: z.string(), facts: z.string(),
      progress: z.object({ title: z.string(), text: z.array(z.string()) }),
      ccna: z.array(z.string()), course: z.string().nullable(),
      skills: z.array(z.object({ name: z.string(), detail: z.string(), proof: z.array(link) })),
      smaller: z.array(z.object({ name: z.string(), href: z.url(), text: z.string() })),
      claude: z.object({ intro: z.string(), items: z.array(z.object({ name: z.string(), text: z.string() })) }),
      contact: z.string(),
    }).strict(),
  }),
  projects: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/projects' }),
    schema: z.object({
      draft, order: z.number(), pair, title: z.string(), what: z.string(), summary: z.string(), status: z.string(),
      sheet: z.array(z.object({ label: z.string(), text: z.string() })), source: z.url().optional(),
    }).strict(),
  }),
  notes: defineCollection({
    loader: glob({ pattern: '*.md', base: process.env.NOTES_DIR ?? './src/content/notes' }),
    schema: z.object({ title: z.string(), subject: z.string(), order: z.number(), updated: z.coerce.date(), page: z.number() }).strict(),
  }),
};
