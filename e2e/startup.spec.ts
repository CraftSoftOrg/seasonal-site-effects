import { expect, test } from '@playwright/test';
import { SITE, decor, expectNothing, visit } from './site.js';

test('FR-001: the script tag and the npm package show the same decoration', async ({ page }) => {
  for (const path of ['', 'npm/']) {
    await visit(page, { path });
    await expect(decor(page).host).toHaveAttribute('data-seasonal-decor', 'christmas');
    await expect(decor(page).canvas).toHaveCount(1);
    await expect(decor(page).pieces('top')).toHaveCount(1);
  }
});

test('FR-002: the content shows before the decoration on a slow network', async ({ page }) => {
  await page.route('**/package/**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 700));
    await route.continue();
  });
  await visit(page, { waitUntil: 'commit' });
  await expect(page.locator('h1')).toBeVisible();
  expect(await decor(page).host.count()).toBe(0);
  await expect(decor(page).canvas).toHaveCount(1);
});

test('FR-002: a resource that never finishes does not block the decoration', async ({ page }) => {
  await page.route('**/hanging.png', () => {});
  await page.route(SITE, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replace('<main>', '<main><img src="/hanging.png" alt="">') });
  });
  await page.goto(SITE + '?decor-preview=tet', { waitUntil: 'domcontentloaded' });
  await expect(decor(page).host).toHaveCount(1, { timeout: 9000 });
});

test('FR-003: a changed config is used after a reload although the host allows caching', async ({ page }) => {
  let corner = 'top-left';
  let requests = 0;
  await page.route('**/decor.config.json', (route) => {
    requests += 1;
    return route.fulfill({
      headers: { 'cache-control': 'max-age=3600', 'content-type': 'application/json' },
      body: JSON.stringify({ version: 1, visitorToggle: { corner } }),
    });
  });
  await visit(page);
  await expect(decor(page).button).toHaveAttribute('data-corner', 'top-left');
  corner = 'bottom-left';
  await page.reload();
  await expect(decor(page).button).toHaveAttribute('data-corner', 'bottom-left');
  expect(requests).toBe(2);
});

test('FR-003 and FR-020: the script tag sets the config path and the stacking order', async ({ page }) => {
  await page.route(SITE, async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace('src="/package/auto.js"', '$& data-config="/files/my.json" data-z-index="7"');
    await route.fulfill({ response, body });
  });
  await page.route('**/files/my.json', (route) => route.fulfill({ json: { version: 1, visitorToggle: { corner: 'top-right' } } }));
  await visit(page);
  await expect(decor(page).button).toHaveAttribute('data-corner', 'top-right');
  await expect(decor(page).host).toHaveCSS('z-index', '7');
});

test('FR-003: a config on another origin is refused', async ({ page }) => {
  let asked = false;
  await page.route('https://example.com/**', (route) => {
    asked = true;
    return route.fulfill({ json: { version: 1, mode: 'off' } });
  });
  await page.route(SITE, async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace('src="/package/auto.js"', '$& data-config="https://example.com/c.json"');
    await route.fulfill({ response, body });
  });
  const messages = await visit(page);
  await expect(decor(page).canvas).toHaveCount(1);
  expect(asked).toBe(false);
  expect(messages.join()).toContain('same origin');
});

test('FR-004: a broken file gives the default decoration and one message', async ({ page }) => {
  const messages = await visit(page, { config: '{ "version": 1, "mode": "off"' });
  await expect(decor(page).canvas).toHaveCount(1);
  expect(messages).toHaveLength(1);
});

test('FR-004: a missing file gives the default decoration and one message', async ({ page }) => {
  await page.route('**/decor.config.json', (route) => route.fulfill({ status: 404, body: '' }));
  const messages = await visit(page);
  await expect(decor(page).canvas).toHaveCount(1);
  expect(messages).toHaveLength(1);
  expect(messages[0]).toContain('404');
});

test('FR-005: the website works when the package cannot be downloaded', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.route('**/package/**', (route) => route.abort());
  await visit(page);
  await page.locator('#order').click();
  await expect(page.locator('#ordered')).toHaveText('1');
  await expectNothing(page);
  expect(errors).toEqual([]);
});

test('FR-005: an error while running stays inside the package', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.addInitScript(() => {
    Element.prototype.attachShadow = () => {
      throw new Error('blocked');
    };
  });
  const messages = await visit(page);
  await expect.poll(() => messages.join()).toContain('blocked');
  await page.locator('#order').click();
  await expect(page.locator('#ordered')).toHaveText('1');
  expect(errors).toEqual([]);
});

test('FR-006: two copies of the package show one decoration', async ({ page }) => {
  await page.route(SITE, async (route) => {
    const response = await route.fetch();
    const tag = '<script type="module" src="/package/auto.js"></script>';
    // The query makes the browser run it as a second, separate copy.
    await route.fulfill({ response, body: (await response.text()).replace(tag, tag + tag.replace('auto.js', 'auto.js?copy=2')) });
  });
  await visit(page);
  await expect(decor(page).canvas).toHaveCount(1);
  await page.waitForTimeout(300);
  await expect(decor(page).host).toHaveCount(1);
});

test('FR-037: shows nothing outside the occasions', async ({ page }) => {
  await visit(page, { date: '2027-05-10' });
  await expectNothing(page);
});

test('FR-038: shows Tet on its day and nothing once the table ends', async ({ page }) => {
  await visit(page, { date: '2027-02-06' });
  await expect(decor(page).host).toHaveAttribute('data-seasonal-decor', 'tet');
  const messages = await visit(page, { date: '2050-01-25' });
  await expectNothing(page);
  expect(messages.join()).toContain('no date for "tet" in 2050');
});

test('FR-039: a disabled occasion does not show', async ({ page }) => {
  await visit(page, { config: { version: 1, occasions: { christmas: { enabled: false } } } });
  await expectNothing(page);
});

test('FR-040: fixed mode ignores the date, off mode shows nothing', async ({ page }) => {
  await visit(page, { date: '2027-05-10', config: { version: 1, mode: 'fixed', fixedOccasion: 'midAutumn' } });
  await expect(decor(page).host).toHaveAttribute('data-seasonal-decor', 'midAutumn');
  await page.unrouteAll();
  await visit(page, { config: { version: 1, mode: 'off' } });
  await expectNothing(page);
});

test('FR-042: the preview address ignores the date, the mode and the visitor choice', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('seasonal-site-effects:off', '1'));
  const off = { version: 1, mode: 'off', occasions: { tet: { enabled: false } } };
  await visit(page, { date: '2027-05-10', config: off, path: '?decor-preview=tet' });
  await expect(decor(page).host).toHaveAttribute('data-seasonal-decor', 'tet');
  await expect(decor(page).canvas).toHaveCount(1);
  await decor(page).button.click();
  await expect(decor(page).canvas).toHaveCount(0);
  await decor(page).button.click();
  expect(await page.evaluate(() => localStorage.getItem('seasonal-site-effects:off'))).toBe('1');
  await page.goto(SITE);
  await expectNothing(page);
});

test('FR-043: the occasion stays when midnight passes', async ({ page }) => {
  await visit(page, { date: '2027-12-26' });
  await expect(decor(page).canvas).toHaveCount(1);
  await page.clock.setFixedTime(new Date('2027-12-27T00:05:00'));
  await page.waitForTimeout(500);
  await expect(decor(page).host).toHaveAttribute('data-seasonal-decor', 'christmas');
  await page.reload();
  await expectNothing(page);
});

test('NFR-006 and NFR-009: a visit only talks to the website itself', async ({ page }) => {
  const origins = new Set<string>();
  page.on('request', (request) => {
    if (!request.url().startsWith('data:')) origins.add(new URL(request.url()).origin);
  });
  await visit(page);
  await expect(decor(page).canvas).toHaveCount(1);
  await decor(page).button.click();
  await page.waitForTimeout(300);
  expect([...origins]).toEqual([new URL(SITE).origin]);
  expect(await page.evaluate(() => Object.entries(localStorage))).toEqual([['seasonal-site-effects:off', '1']]);
});

test('FR-045 and FR-046: a season shows only when turned on, and gives way to a holiday', async ({ page }) => {
  await visit(page, { date: '2027-05-10' });
  await expectNothing(page);
  const occasions = Object.fromEntries(['spring', 'summer', 'autumn', 'winter'].map((id) => [id, { enabled: true }]));
  for (const [date, id] of [['2027-05-10', 'spring'], ['2027-09-15', 'midAutumn'], ['2027-09-16', 'autumn'], ['2028-02-29', 'winter']] as const) {
    await page.unrouteAll();
    await visit(page, { date, config: { version: 1, occasions } });
    await expect(decor(page).host).toHaveAttribute('data-seasonal-decor', id);
  }
});
