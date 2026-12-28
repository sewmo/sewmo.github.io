# Design

> Written by Claude. The direction was chosen by the owner from working mockups in December 2026.

**The idea.** An Ethernet cable has four twisted pairs, and there are four main projects. The home page shows the server,
a cable plugged into it, and the four pairs leading to the projects. Each project keeps the colour of its pair everywhere.

- **Colours carry meaning.** Blue, orange, green and brown belong to the pairs. In the server drawing, orange is the
  break-in attempt, green the warning, blue the owner's own visit. Don't use them as decoration.
- **Ground:** cool white `#FAFBFC`, ink `#18212B`. No yellowish backgrounds and no dark theme.
- **Type:** Newsreader for reading, Hanken Grotesk for labels and drawings, IBM Plex Mono for code only. No condensed type.
- **One bold element:** the cable. Everything around it stays quiet. No cards, badges, icons or counters.
- **The server** must read as a server: front panel, vents, power light, network port, feet. Nothing more.
- **Side notes** stand beside the text on wide screens and under their paragraph on small ones. Keep them short and apart.
- **Motion:** only the path through the server, when somebody chooses one.
- **Paper:** the home page prints as a CV of at most two pages.

If a fifth project becomes a main one, combine two others. A cable has four pairs.

`src/scripts/cable.ts` draws the cable in the browser, because its length depends on the text. It is decoration, and the
page is complete without it. `src/components/Lab.astro` holds the server drawing, once for wide and once for narrow screens.
