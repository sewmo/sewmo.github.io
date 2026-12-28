/** Draws public/share.png, the picture shown when somebody shares a link to the site. Run it again after changing the name. */
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { sway, trace, twist, type Pair } from '../src/lib/cable.ts';
import { person } from '../src/lib/person.ts';

const font = (family: string, file: string) => `@font-face{font-family:${family};font-weight:200 800;src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource-variable/${file}`).toString('base64')})}`;
const order: Pair[] = ['blue', 'orange', 'green', 'brown'], ground = '#FAFBFC', y = 455;
const flip = ([a, b]: [number, number]): [number, number] => [b, a];
const wires = order.map((pair, i) => {
  const end = 335 + i * 80;
  return twist(trace([...sway([y - 9 + i * 6, 480], [end, 760]).map(flip), [1180, end]]), { pair, ground, scale: 1.35, ends: 20 });
});
const cable = `<path d="M-10 ${y}H500" stroke="#141C24" stroke-width="52"/><path d="M-10 ${y}H500" stroke="#25313C" stroke-width="48"/><path d="M-10 ${y - 11}H498" stroke="#46545F" stroke-width="6"/><ellipse cx="500" cy="${y}" rx="11" ry="26" fill="#141C24"/><ellipse cx="500" cy="${y}" rx="8" ry="21" fill="#0E141A"/>`;
const html = `<!doctype html><style>${font('N', 'newsreader/files/newsreader-latin-opsz-normal.woff2')}${font('H', 'hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2')}
body{margin:0;width:1200px;height:630px;background:${ground};color:#18212B;position:relative;overflow:hidden}h1{font:400 132px/1 N;letter-spacing:-.035em;margin:0;position:absolute;left:64px;top:62px}p{font:400 34px/1.3 H;color:#54616C;margin:0;position:absolute;left:70px;top:212px}svg{position:absolute;inset:0}</style>
<h1>${person.name}</h1><p>Linux, networking and security</p><svg width="1200" height="630" fill="none">${cable}<clipPath id="mouth"><path d="M500 ${y - 21}A8 21 0 0 0 500 ${y + 21}V630H1200V0H500Z"/></clipPath><g clip-path="url(#mouth)">${wires.join('')}</g></svg>`;

const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: 'public/share.png' });
await browser.close();
