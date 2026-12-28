/** Draws the cable from the server to the project titles. It is decoration: the page is complete without it. */
import { pairs, sway, trace, turn, twist, type Pair } from '../lib/cable.ts';
type P = [number, number];
const jacket = { body: '#25313C', edge: '#141C24', light: '#46545F', inside: '#0E141A' };
const ground = '#FAFBFC';
const path = (p: P[]) => `M${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
/** T568B, the usual order of the wires in a plug. */
const order: [Pair, boolean][] = [['orange', false], ['orange', true], ['green', false], ['blue', true], ['blue', false], ['green', true], ['brown', false], ['brown', true]];

function plug(k: number, quiet: boolean) {
  const o = [`<rect x="0" y="-13" width="30" height="26" rx="2" fill="#F4F8FA" stroke="#7F909C" stroke-width="1.3"/>`];
  order.forEach(([pair, solid], i) => {
    const d = `M7 ${(-9.45 + i * 2.7).toFixed(2)}H29`;
    o.push(`<path d="${d}" stroke="${pairs[pair]}" stroke-width="2.1"/>${solid ? '' : `<path d="${d}" stroke="#fff" stroke-width="1"/>`}<path d="${d.replace('M7', 'M2').replace('H29', 'H8')}" stroke="#C99A3B" stroke-width="1.6"/>`);
  });
  o.push(`<path d="M27 -15.5H36L49 -14V14L36 15.5H27Z" fill="${jacket.body}" stroke="${jacket.edge}" stroke-width="1.3" stroke-linejoin="round"/>`);
  if (!quiet) o.push(`<path d="M35 -10.5V10.5M39.5 -10.5V10.5M44 -10.5V10.5" stroke="${jacket.edge}" stroke-width="1.3"/>`);
  return `<g transform="scale(${k})">${o.join('')}</g>`;
}

function draw(root: HTMLElement) {
  const svg = root.querySelector<SVGSVGElement>('.cable')!, c = jacket;
  const box = root.getBoundingClientRect(), rel = (e: Element) => { const r = e.getBoundingClientRect(); return { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height }; };
  const port = [...root.querySelectorAll('[data-port]')].find((e) => e.getBoundingClientRect().width || (e.closest('svg') as SVGElement).clientWidth)!;
  const wide = (port as SVGElement).dataset.port === 'wide', at = rel(port), start: P = [at.x + at.w / 2, at.y + at.h / 2];
  const titles = [...root.querySelectorAll<HTMLElement>('[data-pair]')], text = rel(titles[0]!);
  const scale = wide ? 1.12 : 0.6, W = wide ? 33 : 20, k = wide ? 1.2 : 0.72;
  const right = text.x - (wide ? 30 : 7), gap = wide ? 33 : 11.5, lead = wide ? 34 : 4.5;
  const xs = titles.map((_, i) => lead + gap * (titles.length - 1 - i)), mid = (xs[0]! + xs[xs.length - 1]!) / 2;
  const caps = rel(root.querySelector('.captions')!), mouth = caps.y + caps.h + (wide ? 26 : 16), r = wide ? 34 : 8;
  const spine: P[] = wide
    ? [[start[0] - 52, start[1]], [mid + r, start[1]], ...Array.from({ length: 19 }, (_, i) => { const a = (Math.PI / 2) * (i / 18); return [mid + r - r * Math.sin(a), start[1] + r - r * Math.cos(a)] as P; }), [mid, mouth]]
    : [[start[0], start[1] + 30], ...sway([start[0], start[1] + 34], [mid, start[1] + 84]), [mid, mouth]];
  const d = path(spine), out: string[] = [], tilt = W * 0.25;

  // the dark opening goes behind the wires, the front lip over them
  out.push(`<path d="${d}" stroke="${c.edge}" stroke-width="${W}"/>`);
  out.push(`<path d="${d}" stroke="${c.body}" stroke-width="${W - 3}"/>`);
  const shine = trace(spine), pts: P[] = [];
  for (let s = 0; s <= shine.length; s += 3) { const { p, n } = shine.at(s); pts.push([p[0] + n[0] * W * (wide ? 0.2 : -0.2), p[1] + n[1] * W * (wide ? 0.2 : -0.2)]); }
  out.push(`<path d="${path(pts)}" stroke="${c.light}" stroke-width="${W * 0.13}"/>`);
  if (wide) {
    const tall = mouth - (start[1] + r) - 26;
    out.push(`<path id="print" d="M${mid - 4.5} ${start[1] + r + 14}V${mouth - 12}"/><text font-size="12" fill="#C3CED5" style="font-family:var(--sans);font-weight:500;letter-spacing:.06em"><textPath href="#print">${tall > 170 ? 'sewmo\u2003\u20034 pair\u2003\u2003Romania' : 'sewmo\u2003\u20034 pair'}</textPath></text>`);
  }
  out.push(`<ellipse cx="${mid}" cy="${mouth}" rx="${W / 2}" ry="${tilt}" fill="${c.edge}"/><ellipse cx="${mid}" cy="${mouth}" rx="${W / 2 - (wide ? 4 : 2.4)}" ry="${tilt - (wide ? 2.4 : 1.4)}" fill="${c.inside}"/>`);
  const inside = [0.17, 0.06, -0.06, -0.17];
  const wires = titles.map((t, i) => {
    const m = rel(t), y = m.y + parseFloat(getComputedStyle(t).fontSize) * 0.72, bend = wide ? 26 : 8, x = xs[i]!;
    const from: P = [mid + inside[i]! * W, mouth - 4], split = Math.min(mouth + (wide ? 92 : 40), y - bend);
    const line = trace([...sway(from, [x, split]), ...turn(x, y - bend, bend), [Math.max(right, x + bend + 6), y]]);
    return twist(line, { pair: t.dataset.pair as Pair, ground, scale, ends: wide ? 14 : 8 });
  });
  // wires show only inside the opening and below it
  const a = W / 2 - (wide ? 4 : 2.4), b = tilt - (wide ? 2.4 : 1.4);
  out.push(`<clipPath id="mouth"><path d="M${mid - a} ${mouth}A${a} ${b} 0 0 1 ${mid + a} ${mouth}V${mouth + 3}H9999V99999H-999V${mouth + 3}H${mid - a}Z"/></clipPath><g clip-path="url(#mouth)">${[1, 2, 0, 3].map((i) => wires[i] ?? '').join('')}</g>`);
  const turnPlug = wide ? 180 : 90;
  out.push(`<g transform="translate(${start[0]} ${start[1]}) rotate(${turnPlug})">${plug(k, !wide)}</g>`);
  svg.innerHTML = out.join('');
}

for (const root of document.querySelectorAll<HTMLElement>('[data-cable]')) {
  let last = '';
  const again = () => { const r = root.getBoundingClientRect(), key = `${r.width}x${r.height}`; if (key !== last) { last = key; draw(root); } };
  new ResizeObserver(again).observe(root);
  document.fonts.ready.then(() => { last = ''; again(); });
}
