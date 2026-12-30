/** The other pages: the pair that leads to the title, and the pairs and lines in their figures. */
import { clear, colours, el, route, terminal, thin, twist, type Pair, type Point } from './draw.ts';

const main = document.querySelector<HTMLElement>('main')!, pair = (main.dataset.pair ?? 'blue') as Pair;
const phone = matchMedia('(max-width:819px)'), wide = matchMedia('(min-width:1100px)');

function draw() {
  const narrow = phone.matches, wire = narrow ? thin : {};
  const lead = main.querySelector<SVGSVGElement>('.lead > .wire');
  if (lead) {
    const R = clear(lead), h = main.querySelector('h1')!.getBoundingClientRect(), line = parseFloat(getComputedStyle(main.querySelector('h1')!).lineHeight);
    const y = h.top - R.top + line * 0.54, x = narrow ? 14 : 26, end = narrow ? 34 : 70;
    twist(lead, route([[x, 0], [x, y], [end, y]], narrow ? 9 : 15), pair, wire);
    terminal(lead, end, y, narrow ? 0.72 : 1);
  }

  const path = main.querySelector('.path');
  if (path) {
    const svg = path.querySelector('svg')!, R = clear(svg);
    const names = [...path.querySelectorAll('strong')].map((n) => {
      const range = document.createRange();
      range.selectNodeContents(n);
      const r = range.getBoundingClientRect();
      return { left: r.left - R.left, right: r.right - R.left, y: r.top - R.top + r.height / 2 };
    });
    names.slice(1).forEach((b, i) => {
      const a = names[i]!;
      twist(svg, narrow ? `M14 ${a.y + 10}V${b.y - 10}` : `M${a.right + 16} ${a.y + 2}H${b.left - 16}`, pair, { ...wire, flat: 1 });
    });
    if (narrow) for (const n of names) el('circle', { cx: 14, cy: n.y, r: 6, fill: '#25313c' }, svg);
  }

  const ends = main.querySelector('.ends');
  if (ends) {
    const svg = ends.querySelector('svg')!, R = clear(svg), [a, b] = [...ends.querySelectorAll('pre')].map((p) => p.getBoundingClientRect());
    if (a && b) twist(svg, narrow ? `M26 ${a.bottom - R.top - 6}V${b.top - R.top - 38}` : `M${a.right - R.left - 8} ${a.top - R.top + a.height / 2}H${b.left - R.left + 8}`, pair, { ...wire, flat: 1 });
  }

  const map = main.querySelector('.map');
  if (map && wide.matches) {
    const svg = map.querySelector('svg')!, R = clear(svg);
    const at = (name: string): Point => { const r = map.querySelector(`[data-service="${name}"] i`)!.getBoundingClientRect(); return [r.left + r.width / 2 - R.left, r.top + r.height / 2 - R.top]; };
    const line = (p: Pair, points: Point[]) => el('path', { d: route(points, 10), fill: 'none', stroke: colours[p], 'stroke-width': 3.5 }, svg);
    const cowrie = at('Cowrie'), grafana = at('Grafana'), tunnel = at('WireGuard'), prometheus = at('Prometheus');
    line('orange', [[-20, cowrie[1]], grafana]);
    line('blue', [[-20, tunnel[1]], at('BookStack')]);
    line('green', [at('Exporters'), at('Alertmanager')]);
    line('green', [prometheus, [prometheus[0], prometheus[1] - 32], [grafana[0] + 124, prometheus[1] - 32], [grafana[0] + 124, grafana[1]], [grafana[0] + 9, grafana[1]]]);
    map.querySelectorAll<HTMLElement>('.from').forEach((f, i) => { f.style.top = `${[cowrie, tunnel][i]![1] - 11}px`; });
  }
}
document.fonts.ready.then(() => { draw(); addEventListener('resize', draw); });
