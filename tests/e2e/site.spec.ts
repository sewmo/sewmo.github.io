import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
const pages = ['/', '/projects/homelab/', '/projects/honeypot/', '/projects/pcap/', '/projects/pcat/', '/notes/', '/notes/routing/', '/notes/second/', '/no-such-page/'];

for (const path of pages) {
  test(`${path} never scrolls sideways`, async ({ page }) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 390, 768, 991, 992, 1100, 1440, 1920, 2560]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `at ${width}px`).toBe(0);
    }
  });
  test(`${path} is accessible, contacts nobody else and reports no errors`, async ({ page, baseURL }) => {
    const problems: string[] = [];
    page.on('pageerror', (e) => problems.push(String(e)));
    page.on('request', (r) => { if (!r.url().startsWith('data:') && !r.url().startsWith(baseURL!)) problems.push(r.url()); });
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await page.waitForTimeout(400);
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`), `at ${width}px`).toEqual([]);
    }
    expect(problems).toEqual([]);
  });
}

test('every internal link works, and every page can be reached', async ({ page, request, baseURL }) => {
  const seen = new Set<string>(), queue = ['/'];
  while (queue.length) {
    const path = queue.pop()!;
    if (seen.has(path)) continue;
    seen.add(path);
    expect((await request.get(path)).status(), path).toBe(200);
    if (/\.\w+$/.test(path)) continue;
    await page.goto(path);
    for (const href of await page.locator('a[href]').evaluateAll((all) => (all as HTMLAnchorElement[]).map((a) => a.href))) {
      const url = new URL(href);
      if (url.origin !== new URL(baseURL!).origin) continue;
      queue.push(url.pathname);
    }
  }
  expect([...seen]).toEqual(expect.arrayContaining(pages.filter((p) => p !== '/no-such-page/')));
});

test('every pair of the cable ends beside its own project', async ({ page }) => {
  await page.goto('/');
  for (const width of [390, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(400);
    const off = await page.evaluate(() => {
      const ends = [...document.querySelectorAll<SVGPathElement>('.cable path[stroke="#B87333"]')].map((p) => p.getBoundingClientRect());
      return [...document.querySelectorAll('[data-pair]')].map((t) => {
        const r = t.getBoundingClientRect();
        return ends.filter((e) => e.top > r.top && e.bottom < r.bottom && e.right <= r.left + 1 && r.left - e.right < 45).length;
      });
    });
    expect(off, `at ${width}px`).toEqual([2, 2, 2, 2]);
  }
});

test('the paths through the server can be chosen by keyboard', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('radio', { name: 'a break-in attempt' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByText('I get a message on Discord.')).toBeVisible();
  await expect(page.getByText('I read the session in Grafana.')).toBeHidden();
});

test('nothing moves for people who prefer less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('radio', { name: 'a break-in attempt' }).focus();
  await page.keyboard.press('ArrowRight');
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0);
});

test('every page says that the site is a draft, for as long as it is one', async ({ page }) => {
  const draft = /^draft_notice:\s*true/m.test(readFileSync('src/content/home.yaml', 'utf8'));
  for (const path of pages) {
    await page.goto(path);
    await expect(page.getByText('This website is a draft'), path).toHaveCount(draft ? 1 : 0);
  }
});

test('works without JavaScript', async ({ browser, baseURL }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await page.goto(baseURL!);
  await expect(page.getByRole('heading', { name: 'SSH honeypot' })).toBeVisible();
  await page.getByText('a warning', { exact: true }).click();
  await expect(page.getByText('I get a message on Discord.')).toBeVisible();
});

test('prints as a CV of at most two pages', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium can save a PDF');
  await page.goto('/');
  const pdf = (await page.pdf({ format: 'A4', preferCSSPageSize: true })).toString('latin1');
  expect(pdf.match(/\/Type\s*\/Page\b/g)!.length).toBeLessThanOrEqual(2);
});
