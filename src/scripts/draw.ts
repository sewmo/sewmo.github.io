/** Draws the server, the Ethernet cable and its four twisted pairs as SVG. It's decoration: every page is complete without it. */
export type Pair = 'blue' | 'orange' | 'green' | 'brown';
export type Point = [number, number];
type Attributes = Record<string, string | number>;

export const colours: Record<Pair, string> = { blue: '#1d5fa8', orange: '#bf5000', green: '#1f7a45', brown: '#7a4a2d' };
const DARK = '#25313c', TOP = '#3a4854', BACK = '#303d49', EDGE = '#5d6c78', METAL = '#c6cfd5', BOOT = '#1a242d', HOLE = '#0f171e';
const PAPER = '#fafbfc', INSIDE = '#c8d6e0';

export function el<K extends keyof SVGElementTagNameMap>(name: K, attributes: Attributes, parent?: Element): SVGElementTagNameMap[K] {
  const e = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [k, v] of Object.entries(attributes)) e.setAttribute(k, String(v));
  parent?.appendChild(e);
  return e;
}

/** Empties a drawing and gives it the size it has on the page. */
export function clear(svg: SVGSVGElement): DOMRect {
  const r = svg.getBoundingClientRect();
  svg.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
  svg.replaceChildren();
  return r;
}

/** A line through points, with soft corners. */
export function route(points: Point[], radius: number): string {
  const towards = (p: Point, q: Point): Point => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, k = Math.min(radius, l / 2) / l;
    return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  };
  const corners = points.slice(1, -1).map((b, i) => `L${towards(b, points[i]!)}Q${b} ${towards(b, points[i + 2]!)}`);
  return `M${points[0]}${corners.join('')}L${points.at(-1)}`;
}

/** Points beside a path, at a distance that may change along the way. */
function beside(path: SVGPathElement, from: number, to: number, step: number, distance: (s: number) => number): string {
  const L = path.getTotalLength(), out: string[] = [];
  const at = (s: number) => {
    const p = path.getPointAtLength(s), a = path.getPointAtLength(Math.max(0, s - 1)), b = path.getPointAtLength(Math.min(L, s + 1));
    const m = Math.hypot(b.x - a.x, b.y - a.y) || 1, o = distance(s);
    out.push(`${(p.x - ((b.y - a.y) / m) * o).toFixed(1)} ${(p.y + ((b.x - a.x) / m) * o).toFixed(1)}`);
  };
  for (let s = from; s < to; s += step) at(s);
  at(to);
  return `M${out.join('L')}`;
}

export interface Wire { amp?: number; width?: number; half?: number; flat?: number }
export const thin: Wire = { amp: 3.5, width: 3.8, half: 12, flat: 8 };

/** Two strands twisted round each other along any path, ending parallel. One is solid, one white with a stripe. */
export function twist(svg: Element, d: string, pair: Pair, { amp = 5, width: w = 5.4, half = 17, flat = 14 }: Wire = {}) {
  const colour = colours[pair], g = el('g', { fill: 'none' }, svg), guide = el('path', { d, stroke: 'none' }, g);
  const L = guide.getTotalLength(), twisted = L - flat, n = Math.max(1, Math.round(twisted / half - 0.5)), h = twisted / (n + 0.5);
  const strand = (a: number, b: number, side: 1 | -1) =>
    beside(guide, Math.max(0, a), Math.min(L, b), 2, (s) => side * amp * Math.sin((Math.PI * Math.min(s, twisted)) / h));
  const low = { solid: '', white: '' }, top = { solid: '', white: '' };
  // Each piece holds one crossing, and the strand on top alternates.
  for (let k = 0; k <= n; k++) {
    const a = (k - 0.5) * h - 0.4, b = k === n ? L : (k + 0.5) * h + 0.4;
    (k % 2 ? top : low).solid += strand(a, b, 1);
    (k % 2 ? low : top).white += strand(a, b, -1);
  }
  const line = (d: string, stroke: string, width: number) => { if (d) el('path', { d, stroke, 'stroke-width': width }, g); };
  const white = (d: string) => { line(d, colour, w); line(d, '#fff', w - 1.7); line(d, colour, w * 0.22); };
  white(low.white); line(low.solid, colour, w);
  line(top.white, PAPER, w + 2); white(top.white);
  line(top.solid, PAPER, w + 2); line(top.solid, colour, w);
}

/** The contact block that a pair is pushed into from the left. */
export function terminal(svg: Element, x: number, y: number, scale = 1) {
  const g = el('g', { class: 'terminal', transform: `translate(${x} ${y}) rotate(-90) scale(${scale})` }, svg);
  el('path', { d: 'M-17 0h34v11a3 3 0 0 1-3 3h-28a3 3 0 0 1-3-3z', fill: DARK }, g);
  for (const a of [-5, 5]) {
    el('rect', { x: a - 3.6, y: -3, width: 7.2, height: 10, rx: 1, fill: METAL }, g);
    el('rect', { x: a - 0.7, y: -3, width: 1.4, height: 10, fill: DARK }, g);
  }
}

/** The open computer, W by H. On phones it stands on its back, with the port facing down. Returns where the cable plugs in. */
export function server(svg: SVGSVGElement, W: number, H: number, down: boolean): Point {
  svg.replaceChildren();
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const dx = down ? 46 : 54, dy = down ? 24 : 30, foot = down ? 0 : 8;
  const long = (down ? H : W) - dx, size = (down ? W : H) - dy - foot; // front to back, and top to bottom
  const root = el('g', { transform: down ? `matrix(0 1 -1 0 ${size} 0)` : `translate(0 ${dy})` }, svg);
  const add = <K extends keyof SVGElementTagNameMap>(name: K, a: Attributes, parent: Element = root) => el(name, a, parent);

  // feet, top, back and side
  if (!down) for (const u of [34, long - 74]) add('path', { d: `M${u} ${size - 1}h40l-4 ${foot + 1}h-32z`, fill: BOOT });
  add('path', { d: `M5 0L${dx} ${-dy}H${long + dx}L${long} 0z`, fill: TOP });
  add('path', { d: `M${long} 0l${dx} ${-dy}v${size}l${-dx} ${dy}z`, fill: BACK });
  add('path', { d: `M7 0H${long}V${size}H7a7 7 0 0 1-7-7V7a7 7 0 0 1 7-7z`, fill: DARK });
  add('path', { d: `M24 0V${size}`, stroke: BOOT, 'stroke-width': 2 });
  add('path', { d: `M25.5 0V${size}`, stroke: EDGE, 'stroke-width': 0.8 });
  add('path', { d: `M6 .5H${long}L${long + dx} ${-dy + 0.5}M${long - 0.5} 0V${size}`, stroke: EDGE, fill: 'none' });

  // the opening, and vents beside it
  const u = 66, m = down ? 13 : 15;
  add('rect', { x: u - 2, y: m - 2, width: long - u - m + 4, height: size - 2 * m + 4, rx: 5, fill: EDGE });
  add('rect', { x: u, y: m, width: long - u - m, height: size - 2 * m, rx: 3.5, fill: INSIDE });
  const rows = down ? 9 : 8;
  for (let i = 0; i < 3; i++) for (let j = 0; j < rows; j++)
    add('circle', { cx: (down ? 36 : 34) + i * 10, cy: (down ? 28 : size - 34 - 10 * (rows - 1)) + j * 10, r: down ? 2.7 : 2.9, fill: HOLE });

  // the back: network port, two lights, other sockets, vents
  const port = down ? size - 32 : size * 0.15, face = add('g', { transform: `matrix(${dx / 100} ${-dy / 100} 0 1 ${long} 0)` });
  const [vents, slots] = down ? [size * 0.1, size * 0.38] : [size * 0.72, size * 0.58];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) add('ellipse', { cx: 23 + i * 18, cy: vents + 8 + j * 12, rx: 5.4, ry: 3.1, fill: HOLE }, face);
  for (const i of [0, 1]) add('rect', { x: 16, y: slots + i * 15, width: 68, height: 10, rx: 2, fill: 'none', stroke: EDGE, 'stroke-width': 1.4 }, face);
  add('rect', { x: 12, y: port - 31, width: 76, height: 58, rx: 4, fill: METAL }, face);
  add('rect', { x: 26, y: port - 12, width: 48, height: 26, rx: 2, fill: HOLE }, face);
  add('rect', { x: 24, y: port - 24, width: 20, height: 7, rx: 1.5, fill: '#29b765', class: 'light' }, face);
  add('rect', { x: 56, y: port - 24, width: 20, height: 7, rx: 1.5, fill: '#d99a1c' }, face);
  const others = down ? port - 105 : port + 37, socket = { fill: HOLE, stroke: EDGE, 'stroke-width': 1.2 };
  for (const i of [0, 1]) {
    for (const j of [0, 1]) add('rect', { x: 16 + i * 38, y: others + j * 13, width: 30, height: 8, rx: 1, ...socket }, face);
    add('path', { d: `M${16 + i * 38} ${others + 29}h30v7l-5 4h-25z`, ...socket }, face);
  }

  // the clear plug with its eight wires
  const px = long + dx / 2, py = port - dy / 2 + 1, plug = add('g', { transform: `translate(${px} ${py})` });
  add('path', { d: 'M4-10l16-5v5z', fill: '#aebbc4' }, plug);
  add('rect', { x: -1, y: -10, width: 26, height: 20, rx: 1.5, fill: '#eef4f7', stroke: '#7f8e99' }, plug);
  ['#e9a36b', colours.orange, '#8fc7a3', colours.blue, '#8fb3dd', colours.green, '#c6a48d', colours.brown]
    .forEach((stroke, i) => add('path', { d: `M5 ${-7 + i * 2}H25`, stroke, 'stroke-width': 1.4 }, plug));
  for (let i = 0; i < 4; i++) add('path', { d: `M0 ${-6 + i * 4}h5`, stroke: '#d2a12e', 'stroke-width': 2 }, plug);
  return down ? [size - py, px] : [px, py + dy];
}

/** Ribbed boot, smooth jacket with one highlight, and the longest print that fits. `ends` says which way both ends point. */
export function cable(svg: Element, d: string, ends: [Point, Point, Point, Point], wide: number, prints: string[] = []) {
  const jacket = el('path', { d, fill: 'none', stroke: DARK, 'stroke-width': wide }, svg), L = jacket.getTotalLength(), r = wide / 2;
  const along = (k: number) => beside(jacket, 0, L, 3, () => -k);
  el('path', { d: along(wide * 0.29), fill: 'none', stroke: '#8fa0ac', 'stroke-width': wide * 0.2, opacity: 0.28 }, svg);
  el('path', { d: along(wide * 0.3), fill: 'none', stroke: '#c3ced6', 'stroke-width': wide * 0.07, opacity: 0.5 }, svg);
  const [start, next, before, end] = ends, angle = (a: Point, b: Point) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  const boot = el('g', { transform: `translate(${start}) rotate(${angle(start, next)})` }, svg);
  el('path', { d: `M-34 -10.5L-28 -12L4 ${-r - 1.5}V${r + 1.5}L-28 12L-34 10.5z`, fill: BOOT }, boot);
  for (let i = 0; i < 5; i++) {
    const x = -27 + i * 6.2, y = 11 + (r - 10) * (i / 5);
    el('path', { d: `M${x} ${-y}V${y}`, stroke: '#52616d', 'stroke-width': 1.8 }, boot);
  }
  el('ellipse', { rx: wide * 0.16, ry: r, fill: '#111a21', transform: `translate(${end}) rotate(${angle(before, end)})` }, svg);
  if (!prints.length) return;
  const line = el('path', { id: 'jacket', d: along(-wide * 0.15), fill: 'none' }, svg), room = line.getTotalLength();
  const text = el('text', { class: 'print', 'text-anchor': 'middle', 'font-size': wide * 0.36 }, svg);
  const path = el('textPath', { href: '#jacket', startOffset: room * 0.49 }, text);
  for (const print of prints) {
    path.textContent = print;
    if (text.getComputedTextLength() < room - 44) return;
  }
  text.remove();
}
