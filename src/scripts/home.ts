/** The home page: the server, the cable to the four projects, and the path that somebody chose. */
import { cable, clear, colours, el, route, server, terminal, thin, twist, type Pair, type Point } from './draw.ts';

const rig = document.querySelector<HTMLElement>('.rig')!, box = rig.querySelector<HTMLElement>('.case')!, shell = box.querySelector('svg')!, over = rig.querySelector<SVGSVGElement>('.over')!;
const phone = matchMedia('(max-width:999px)'), still = matchMedia('(prefers-reduced-motion:reduce)');
const order: Pair[] = ['blue', 'orange', 'green', 'brown'];

function draw(moving = false) {
  const R = clear(over);
  const place = (e: Element) => {
    const r = e.getBoundingClientRect();
    return { left: r.left - R.left, top: r.top - R.top, width: r.width, height: r.height, x: r.left + r.width / 2 - R.left, y: r.top + r.height / 2 - R.top };
  };
  const B = place(box), plug = server(shell, B.width, B.height, phone.matches), x = plug[0] + B.left, y = plug[1] + B.top;
  const jacks = [...rig.querySelectorAll('.jack')].map(place);
  if (phone.matches) {
    const end = jacks[0]!.y - 46;
    jacks.forEach((t, i) => {
      const lane = x + 3 - i * 10, start = x + 5 - i * 3.4;
      twist(over, route([[start, end - 8], [start, end + 8], [lane, end + 26], [lane, t.y], [t.left, t.y]], 9), order[i]!, thin);
      terminal(over, t.left, t.y, 0.72);
    });
    const a: Point = [x, y + 56], b: Point = [x, end];
    cable(over, `M${a}L${b}`, [a, b, a, b], 22);
  } else {
    const end = jacks[0]!.left - 76, low = (jacks[2]!.y + jacks[3]!.y) / 2 + 4, start = x + 56, reach = (end - start) * 1.12;
    jacks.forEach((t, i) => {
      const from = low - 6 + i * 4, lane = end + 17 + (i < 3 ? i * 18 : 0);
      twist(over, route([[end - 8, from], [lane, from], [lane, t.y], [t.left, t.y]], 14), order[i]!);
      terminal(over, t.left, t.y);
    });
    const full = 'SEWMO  4 PAIR  CAT 5E  U/UTP';
    cable(over, `M${start} ${y}C${start + reach} ${y} ${end - reach} ${low} ${end} ${low}`, [[start, y], [start + 1, y], [end - 1, low], [end, low]], 30, [full, 'SEWMO  4 PAIR']);
  }

  // The chosen path. Its list is the only one that's visible.
  const stops = [...rig.querySelectorAll<HTMLElement>('.stops')].find((l) => l.offsetParent)!;
  const dots = [...stops.querySelectorAll('.stop')].map((s) => ({ ...place(s.querySelector('i')!), side: s.classList.contains('side') }));
  const event = [...rig.querySelectorAll<HTMLElement>('.event')].find((e) => e.offsetParent)!;
  const from = place(event).y, main = dots[0]!.x, colour = colours[stops.dataset.pair as Pair];
  const g = el('g', { fill: 'none', stroke: colour, 'stroke-width': 3.5 }, over);
  const line = el('path', { d: `M${main} ${from}V${dots.at(-1)!.y}`, pathLength: 1 }, g);
  for (const d of dots) if (d.side) el('path', { d: `M${main} ${d.y}H${d.x}` }, g);
  el('circle', { cx: main, cy: from, r: 5.5, fill: colour, stroke: 'none' }, g);
  if (moving && !still.matches) line.animate([{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { duration: 650, easing: 'ease-out' });
}

/** The light of the network port, three times, as if the cable was just plugged in. */
function blink() {
  if (still.matches) return;
  shell.querySelector('.light')!.animate([1, 0.05, 1, 0.05, 1, 0.05, 1].map((opacity) => ({ opacity })), 1050);
}

rig.addEventListener('change', () => { draw(true); blink(); });
document.fonts.ready.then(() => {
  draw();
  addEventListener('resize', () => draw());
  try {
    if (!sessionStorage.getItem('seen')) setTimeout(blink, 350);
    sessionStorage.setItem('seen', '1');
  } catch { /* storage is turned off */ }
});
