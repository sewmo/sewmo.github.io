# Design

> Written by Claude. The owner chose the direction from working mockups in December 2026, after a review by a second Claude
> session that saw only the finished website.

**The idea.** An Ethernet cable has four twisted pairs, and there are four main projects. The home page shows the server,
a cable plugged into it, and the four pairs leading to the projects beside it. Each project keeps the colour of its pair.

- **The goal:** an employer knows who this is and what they do within a minute. The site shouldn't look made by an AI.
- **Colours carry meaning.** Blue, orange, green and brown belong to the pairs. On the server, orange is the break-in
  attempt, green the warning, blue the owner's own visit. Don't use them as decoration.
- **Ground:** cool white `#fafbfc`, ink `#18212b`, and a deeper blue-grey `#c8d6e0` inside the server. No dark theme.
- **Type:** Newsreader for headings and longer text, Hanken Grotesk for short text, IBM Plex Mono for code only.
- **One bold element:** the cable. It has a smooth jacket and a ribbed boot, like a real one. Its print is never cut.
- **The server** is a small office PC, open at the side. It shows only the services on the chosen path.
- **First screen:** at 1366 by 768, the names of all four projects are visible. A test checks this.
- **Motion:** the chosen path draws itself, and the light of the port blinks. Nothing else moves, and nothing at all for people
  who prefer less motion.
- **Paper:** the home page prints as a CV of at most two pages.

**Project pages** share one format: the pair leads to the title, the opening is on the left, the facts on the right. Then
come the strongest evidence, how it works, what went wrong or is missing, and what's next. Headings and figures fit each
project. The right column is only used when something belongs there. Lines stay at 640 pixels or less.

**Avoid:** cards that lift, coloured left borders, rows of giant numbers, fake terminal windows, badges, "View project"
buttons, and sections that fade in.

If a fifth project becomes a main one, combine two others. A cable has four pairs.

`src/scripts/draw.ts` draws everything in the browser, because its size depends on the text. It is decoration, and every page is
complete without it.
