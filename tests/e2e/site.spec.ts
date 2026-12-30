import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
const pages = ['/', '/projects/homelab/', '/projects/honeypot/', '/projects/pcap/', '/projects/pcat/', '/projects/other/', '/notes/', '/notes/routing/', '/notes/second/', '/no-such-page/'];

for (const path of pages) {
  test(`${path} never scrolls sideways`, async ({ page }) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 390, 819, 820, 999, 1000, 1099, 1100, 1440, 1920, 2560]) {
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
  const seen = new Set<string>(), targets = new Set<string>(), queue = ['/'];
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
      if (url.hash) targets.add(url.pathname + url.hash);
    }
  }
  for (const target of targets) {
    await page.goto(target);
    expect(await page.evaluate(() => !!document.getElementById(decodeURIComponent(location.hash.slice(1)))), target).toBe(true);
  }
  expect([...seen]).toEqual(expect.arrayContaining(pages.filter((p) => p !== '/no-such-page/')));
});

test('every pair of the cable is plugged in beside its own project', async ({ page }) => {
  await page.goto('/');
  for (const width of [390, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(400);
    const beside = await page.evaluate(() => {
      const ends = [...document.querySelectorAll('.over .terminal')].map((t) => t.getBoundingClientRect());
      return [...document.querySelectorAll('article h2')].map((h) => {
        const r = h.getBoundingClientRect();
        return ends.filter((e) => e.bottom > r.top && e.top < r.bottom && e.right <= r.left && r.left - e.right < 30).length;
      });
    });
    expect(beside, `at ${width}px`).toEqual([1, 1, 1, 1]);
  }
});

test('the first screen shows the server and all four projects', async ({ page }) => {
  for (const [width, height, last] of [[1440, 900, 'article:last-child .fact'], [1440, 900, '.case'], [1366, 768, 'article:last-child h2 a']] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const box = (await page.locator(last).boundingBox())!;
    expect(box.y + box.height, `${last} at ${width}x${height}`).toBeLessThanOrEqual(height);
  }
});

test('the chosen path is drawn on top of the server, through its four stops', async ({ page }) => {
  await page.goto('/');
  for (const [name, colour] of [['a warning', '#1f7a45'], ['me, away from home', '#1d5fa8'], ['a break-in attempt', '#bf5000']] as const) {
    await page.getByRole('radio', { name }).check({ force: true });
    await expect(page.locator('.stops:visible .stop')).toHaveCount(4);
    await expect(page.locator(`.over g[stroke="${colour}"] path[pathLength]`)).toHaveCount(1);
  }
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.inside')!).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
});

test('the paths through the server can be chosen by keyboard', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('radio', { name: 'a break-in attempt' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByText('Takes over when a rule is broken, and I get a message on Discord.')).toBeVisible();
  await expect(page.getByText('I read the session here.')).toBeHidden();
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
  await expect(page.getByText('Takes over when a rule is broken, and I get a message on Discord.')).toBeVisible();
});

test('prints as a CV of at most two pages', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium can save a PDF');
  await page.goto('/');
  const pdf = (await page.pdf({ format: 'A4', preferCSSPageSize: true })).toString('latin1');
  expect(pdf.match(/\/Type\s*\/Page\b/g)!.length).toBeLessThanOrEqual(2);
});
