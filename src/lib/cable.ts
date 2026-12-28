/**
 * Shared by the build and the browser. Draws twisted pairs as in an Ethernet cable: one solid wire and one white wire with a stripe.
 */
export type Pair = 'blue' | 'orange' | 'green' | 'brown';
export const pairs: Record<Pair, string> = { blue: '#1F5FA8', orange: '#BD5209', green: '#1D7A47', brown: '#7C4A2D' };
/** Real cables twist each pair at a different rate, so that they disturb each other less. */
export const pitch: Record<Pair, number> = { orange: 52, green: 40, blue: 46, brown: 58 };

type Point = [number, number];
interface Line { at: (s: number) => { p: Point; n: Point }; length: number }

const f = (n: number) => n.toFixed(1);

/** Straight down, a quarter turn, then right. */
export function elbow(x: number, drop: number, r: number, right: number): Line {
  const v = drop - r, arc = (Math.PI / 2) * r, h = right - x - r;
  return {
    length: v + arc + h,
    at(s) {
      if (s <= v) return { p: [x, s], n: [1, 0] };
      if (s <= v + arc) {
        const a = (s - v) / r;
        return { p: [x + r - r * Math.cos(a), v + r * Math.sin(a)], n: [Math.cos(a), -Math.sin(a)] };
      }
      return { p: [x + r + (s - v - arc), drop], n: [0, -1] };
    },
  };
}
export const down = (x: number, length: number): Line => ({ length, at: (s) => ({ p: [x, s], n: [1, 0] }) });
export const across = (y: number, length: number): Line => ({ length, at: (s) => ({ p: [s, y], n: [0, -1] }) });

interface Options { pair: Pair; ground: string; amp?: number; wire?: number; from?: number; to?: number; ends?: number; scale?: number }

/** SVG markup for a pair along a line. With `ends`, the last part is untwisted and shows its copper. */
export function twist(line: Line, { pair, ground, amp = 5, wire = 7.4, scale = 1, from = 0, to = line.length, ends = 0 }: Options): string {
  amp *= scale; wire *= scale;
  const colour = pairs[pair], P = pitch[pair] * scale, out: string[] = [];
  const strand = (side: 1 | -1, a: number, b: number, offset?: number) => {
    const steps = Math.max(2, Math.ceil((b - a) / (2.6 * scale))), pts: string[] = [];
    for (let i = 0; i <= steps; i++) {
      const s = a + ((b - a) * i) / steps, { p, n } = line.at(s);
      const o = side * (offset ?? amp * Math.sin((2 * Math.PI * s) / P));
      pts.push(`${f(p[0] + n[0] * o)} ${f(p[1] + n[1] * o)}`);
    }
    return `M${pts.join('L')}`;
  };
  const draw = (d: string, solid: boolean, halo: boolean) => {
    if (halo) out.push(`<path d="${d}" stroke="${ground}" stroke-width="${wire + 2 * scale}"/>`);
    out.push(`<path d="${d}" stroke="${colour}" stroke-width="${wire}" stroke-linecap="round"/>`);
    if (!solid) {
      out.push(`<path d="${d}" stroke="#fff" stroke-width="${f(wire - 1.7 * Math.max(scale, .8))}" stroke-linecap="round"/>`);
      out.push(`<path d="${d}" stroke="${colour}" stroke-width="${f(1.5 * scale)}" stroke-linecap="round"/>`);
    }
  };
  // Each piece holds one crossing, and the wire on top alternates.
  const half = P / 2, last = ends ? (Math.floor((to - ends) / half - 0.5) + 0.5) * half : to;
  for (let k = Math.floor(from / half); (k - 0.5) * half < last; k++) {
    const a = (k - 0.5) * half, b = Math.min((k + 0.5) * half, last), top = k % 2 === 0 ? 1 : -1;
    draw(strand(-top as 1 | -1, a, b), top !== 1, false);
    draw(strand(top as 1 | -1, a, b), top === 1, true);
  }
  if (ends) {
    const sign = Math.round(last / half - 0.5) % 2 === 0 ? 1 : -1;
    for (const side of [1, -1] as const) {
      const o = amp * sign;
      out.push(`<path d="${strand(side, to - 9 * scale, to, o)}" stroke="#B87333" stroke-width="${f(2.6 * scale)}" stroke-linecap="round"/>`);
      draw(strand(side, last, to - 9 * scale, o), side === 1, false);
    }
  }
  return out.join('');
}

export const uri = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

/** A line through any points, evenly walkable. */
export function trace(pts: Point[]): Line {
  const at: number[] = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  const length = at[at.length - 1]!;
  let i = 1;
  return {
    length,
    at(s) {
      if (at[i - 1]! > s) i = 1;
      while (i < pts.length - 1 && at[i]! < s) i++;
      const [a, b] = [pts[i - 1]!, pts[i]!], d = at[i]! - at[i - 1]! || 1, t = (s - at[i - 1]!) / d;
      const u: Point = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
      return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], n: [u[1], -u[0]] };
    },
  };
}

/** Points along a gentle S from one height to another. */
export function sway([x0, y0]: Point, [x1, y1]: Point): Point[] {
  return Array.from({ length: 41 }, (_, i) => {
    const t = i / 40, e = t * t * (3 - 2 * t);
    return [x0 + (x1 - x0) * e, y0 + (y1 - y0) * t] as Point;
  });
}

/** Points along a quarter turn that starts downwards and ends to the right. */
export const turn = (x: number, y: number, r: number): Point[] =>
  Array.from({ length: 19 }, (_, i) => { const a = (Math.PI / 2) * (i / 18); return [x + r - r * Math.cos(a), y + r * Math.sin(a)] as Point; });
