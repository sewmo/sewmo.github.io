# sewmo.github.io

> Written by Claude.

The source of my personal website, <https://sewmo.github.io>. A static site made with [Astro](https://astro.build).

| Command | What it does |
|---|---|
| `npm install` | Installs what the site needs. Run it once |
| `npm run dev` | Shows the site at <http://localhost:4321> while you edit |
| `npm run notes` | Brings the pages tagged `public` from BookStack. Add `-- --dry` to only see what would change |
| `npm run verify` | Runs every check |
| `npm run build` | Builds the site for publishing. Refuses private details, and drafts unless every page says so |

**Where the text is:** the home page in `src/content/home.yaml`, the projects in `src/content/projects/`, the page with the
other projects in `src/content/other.yaml`. The words in the map of the homelab are in `src/components/figures/Map.astro`.
Notes are edited in BookStack, never here, because the next `npm run notes` would replace the change.

**How a project's text becomes its page:** write plain Markdown. `## ` starts a section, and what comes before the first one
is the opening. Text inside `<aside>` stands on the right, and `<figure data-show="…">` places a figure. The full rules are at the
top of `src/lib/sections.ts`.

**Drafts:** a text marked `draft: true` is only published while `draft_notice: true` in `src/content/home.yaml` shows a line about
it on every page.

**To publish:** run `npm run build`, then commit and push to `main`. GitHub does the rest.

**First use of the notes command:** copy `.env.example` to `.env` and fill it in. Keep your real addresses in
`.leak-denylist`. Git ignores both files.

The previous, hand-made website is kept under the tag `handmade-2026`. [AUTHORSHIP.md](AUTHORSHIP.md) says who made what.
