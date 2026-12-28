import { expect, test, type Page } from '@playwright/test';
import { SITE, decor, expectNothing, visit } from './site.js';

const TEXT = 'Shop nghỉ Tết từ 28 đến mùng 6';
const tet = (notice: object, style: object = {}) => ({ version: 1, style, occasions: { tet: { notice: { text: TEXT, ...notice } } } });

test('FR-048: a notice shows with its own occasion only', async ({ page }) => {
  await visit(page, { date: '2027-02-01', config: tet({}) });
  await expect(decor(page).notice).toBeVisible();
  await expect(decor(page).notice.locator('span')).toHaveText(TEXT);
  await page.unrouteAll();
  await visit(page, { date: '2027-12-20', config: tet({}) });
  await expect(decor(page).host).toHaveAttribute('data-seasonal-decor', 'christmas');
  await expect(decor(page).notice).toBeHidden();
  await page.unrouteAll();
  await visit(page, { date: '2027-05-01', config: tet({}) });
  await expectNothing(page);
});

test('FR-048 and NFR-007: markup in a notice stays text', async ({ page }) => {
  const text = '<img src=x onerror="document.title=1"><b>50%</b>';
  await visit(page, { date: '2027-02-01', config: tet({ text }) });
  await expect(decor(page).notice.locator('span')).toHaveText(text);
  await expect(decor(page).notice.locator('img')).toHaveCount(0);
  await expect(page).toHaveTitle('Tiệm Gốm Bến Sông');
});

test('FR-049: it counts down to the main day', async ({ page }) => {
  await visit(page, { date: '2027-02-01', config: tet({ countdown: 'mainDay' }) });
  await expect(decor(page).notice.locator('b')).toHaveText('Còn 5 ngày');
});

test('FR-049: it disappears at midnight on an open page, and only the decoration stays', async ({ page }) => {
  await page.route('**/decor.config.json', (route) => route.fulfill({ json: tet({ until: '2027-02-05', countdown: 'until' }, { motion: false }) }));
  await page.clock.install({ time: new Date('2027-02-05T23:50:00') });
  await page.goto(SITE);
  await expect(decor(page).notice.locator('b')).toHaveText('Còn 10 phút');
  await page.clock.fastForward('09:00');
  await expect(decor(page).notice.locator('b')).toHaveText('Còn 1 phút');
  await page.clock.fastForward('01:30');
  await expect(decor(page).notice).toBeHidden();
  await expect(decor(page).host).toBeVisible();
});

test('FR-050: a closed notice stays closed in this tab, a new one shows', async ({ page }) => {
  let config = tet({});
  await page.route('**/decor.config.json', (route) => route.fulfill({ json: config }));
  await visit(page, { date: '2027-02-01' });
  await decor(page).notice.getByRole('button', { name: 'Đóng thông báo' }).click();
  await expect(decor(page).notice).toBeHidden();
  await page.reload();
  await expect(decor(page).pieces('top')).not.toHaveCount(0);
  await expect(decor(page).notice).toBeHidden();
  config = tet({ text: 'Mở cửa lại rồi' });
  await page.reload();
  await expect(decor(page).notice).toBeVisible();
});

test('FR-050: turning the decoration off keeps the notice', async ({ page }) => {
  await visit(page, { date: '2027-02-01', config: tet({}) });
  await decor(page).button.click();
  await expect(decor(page).pieces()).toHaveCount(0);
  await expect(decor(page).notice).toBeVisible();
});

test('FR-050: the keyboard closes it', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Safari only tabs to buttons when a system setting is on');
  await visit(page, { date: '2027-02-01', config: tet({}) });
  const close = decor(page).notice.getByRole('button');
  await expect(close).toBeVisible();
  for (let i = 0; i < 20 && !(await close.evaluate((button) => button.matches(':focus'))); i += 1) await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(decor(page).notice).toBeHidden();
  await expect(decor(page).button).toBeFocused();
  const size = { width: 32, height: 32 };
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  expect(await close.boundingBox()).toMatchObject(size);
});

test('a notice shows alone when there is no decoration, without a button to turn anything off', async ({ page }) => {
  await visit(page, { date: '2027-02-01', config: tet({}, { motion: false, frame: false }) });
  await expect(decor(page).notice).toBeVisible();
  await expect(decor(page).button).toBeHidden();
  await decor(page).notice.getByRole('button').click();
  await expect(decor(page).host).toBeHidden();
  await page.unrouteAll();
  await page.evaluate(() => sessionStorage.clear());
  await page.setViewportSize({ width: 375, height: 700 });
  await visit(page, { date: '2027-02-01', config: tet({}, { showOnMobile: false }) });
  await expect(decor(page).notice).toBeVisible();
  await expect(decor(page).pieces()).toHaveCount(0);
});

for (const position of ['top', 'bottom'] as const) {
  test(`the longest notice fits a small phone at the ${position} and leaves the page usable`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const text = 'Nghỉ lễ đến hết tuần '.repeat(6).slice(0, 120);
    await visit(page, { date: '2027-02-01', config: tet({ text, position, countdown: 'mainDay' }) });
    const box = (await decor(page).notice.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    expect(box.height).toBeLessThan(640 / 3);
    expect(position === 'top' ? box.y : 640 - box.y - box.height).toBeCloseTo(12, 0);
    const button = (await decor(page).button.boundingBox())!;
    expect(button.x).toBeGreaterThanOrEqual(box.x + box.width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await page.locator('#order').click();
    await expect(page.locator('#ordered')).toHaveText('1');
  });
}

const PLACES = ['top-left', 'top', 'top-right', 'bottom-left', 'bottom', 'bottom-right'] as const;
for (const position of PLACES) {
  test(`FR-054: a notice at ${position} is in its place and never on the button`, async ({ page }) => {
    const text = 'Nghỉ lễ đến hết tuần '.repeat(6).slice(0, 120);
    for (const width of [1280, 768, 767, 320]) {
      await page.setViewportSize({ width, height: 640 });
      for (const [size, words] of [['small', 'Sale'], ['large', text]] as const) {
        for (const corner of ['top-left', 'top-right', 'bottom-left', 'bottom-right']) {
          await page.unrouteAll();
          await visit(page, { date: '2027-02-01', config: { ...tet({ text: words, position, textSize: size, countdown: 'mainDay' }), visitorToggle: { corner } } });
          await expect(decor(page).notice).toBeVisible();
          await expect(decor(page).button).toBeVisible();
          const box = (await decor(page).notice.boundingBox())!;
          const button = (await decor(page).button.boundingBox())!;
          const apart = box.x >= button.x + button.width || button.x >= box.x + box.width || box.y >= button.y + button.height || button.y >= box.y + box.height;
          expect(apart, `${width} px, ${size}, button ${corner}`).toBe(true);
          expect(box.x).toBeGreaterThanOrEqual(12);
          expect(box.x + box.width).toBeLessThanOrEqual(width - 12);
          expect(position.startsWith('top') ? box.y : 640 - box.y - box.height).toBeCloseTo(12, 0);

          const viewport = await page.evaluate(() => document.documentElement.clientWidth);
          const inset = corner === position ? 58 : 12;
          if (width < 768 || !position.includes('-')) expect(Math.abs(box.x + box.width / 2 - viewport / 2)).toBeLessThan(9);
          else if (position.endsWith('left')) expect(box.x).toBeCloseTo(inset, 0);
          else expect(Math.abs(viewport - box.x - box.width - inset)).toBeLessThan(17);
        }
      }
    }
  });
}

test('FR-054: color, strength and text size are shown, and the words turn black on a light color', async ({ page }) => {
  const look = () =>
    decor(page).notice.evaluate((bar) => {
      const { backgroundColor, color, fontSize, textShadow, opacity } = getComputedStyle(bar);
      return { backgroundColor, color, fontSize, shadow: textShadow !== 'none', opacity };
    });
  await visit(page, { date: '2027-02-01', config: tet({ color: '#ffee99', opacity: 70, textSize: 'large' }) });
  await expect(decor(page).notice).toBeVisible();
  expect(await look()).toEqual({ backgroundColor: 'rgba(255, 238, 153, 0.7)', color: 'rgb(0, 0, 0)', fontSize: '18px', shadow: true, opacity: '1' });
  // Browsers do not hand this down to buttons by themselves.
  await expect(decor(page).notice.getByRole('button')).not.toHaveCSS('text-shadow', 'none');

  // A config from before these settings, and one with a bad color.
  for (const values of [{}, { color: 'red;position:static' }]) {
    await page.unrouteAll();
    await visit(page, { date: '2027-02-01', config: tet(values) });
    await expect(decor(page).notice).toBeVisible();
    expect(await look()).toEqual({ backgroundColor: 'rgb(179, 32, 42)', color: 'rgb(255, 255, 255)', fontSize: '15px', shadow: false, opacity: '1' });
    await expect(decor(page).notice).toHaveAttribute('data-position', 'bottom');
  }
});

test.describe('FR-056: a banner for any time', () => {
  const general = (banner: object = {}, rest: object = {}) => ({ version: 1, banner: { text: 'Free delivery', ...banner }, ...rest });
  const words = (page: Page) => decor(page).notice.locator('span');

  test('shows outside every occasion, alone and without pictures', async ({ page }) => {
    const messages = await visit(page, { date: '2027-05-01', config: general() });
    await expect(words(page)).toHaveText('Free delivery');
    await expect(decor(page).notice).toHaveCSS('background-color', 'rgb(36, 64, 107)');
    await expect(decor(page).button).toBeHidden();
    await expect(decor(page).pieces()).toHaveCount(0);
    await expect(decor(page).canvas).toHaveCount(0);
    expect(messages).toEqual([]);
    const art = await page.evaluate(() => performance.getEntriesByType('resource').filter(({ name }) => /frame|particles/.test(name)).length);
    expect(art).toBe(0);
  });

  test('shows when decorations are off, and next to one', async ({ page }) => {
    await visit(page, { date: '2027-02-01', config: general({}, { mode: 'off' }) });
    await expect(words(page)).toHaveText('Free delivery');
    await expect(decor(page).pieces()).toHaveCount(0);
    await page.unrouteAll();
    await visit(page, { date: '2027-02-01', config: general() });
    await expect(words(page)).toHaveText('Free delivery');
    await expect(decor(page).pieces()).not.toHaveCount(0);
    await expect(decor(page).button).toBeVisible();
  });

  test('gives way to the notice of the occasion, and comes back at midnight when that one ends', async ({ page }) => {
    const config = general({ position: 'top' }, { occasions: { tet: { notice: { text: TEXT, until: '2027-02-05' } } } });
    await page.route('**/decor.config.json', (route) => route.fulfill({ json: config }));
    await page.clock.install({ time: new Date('2027-02-05T23:59:00') });
    await page.goto(SITE);
    await expect(words(page)).toHaveText(TEXT);
    await page.clock.fastForward('01:30');
    await expect(words(page)).toHaveText('Free delivery');
    await expect(decor(page).notice).toHaveAttribute('data-position', 'top');
    await expect(decor(page).notice).toHaveCSS('background-color', 'rgb(36, 64, 107)');
  });

  test('does not take the place of a notice the visitor closed', async ({ page }) => {
    const config = general({}, { occasions: { tet: { notice: { text: TEXT } } } });
    await visit(page, { date: '2027-02-01', config });
    await decor(page).notice.getByRole('button').click();
    await expect(decor(page).notice).toBeHidden();
    await page.reload();
    await expect(decor(page).pieces('top')).not.toHaveCount(0);
    await expect(decor(page).notice).toBeHidden();
    // After Tet the other one shows. Once that is closed too, neither comes back.
    await page.clock.setFixedTime(new Date('2027-05-01T10:00:00'));
    await page.reload();
    await expect(words(page)).toHaveText('Free delivery');
    await decor(page).notice.getByRole('button').click();
    for (const date of ['2027-05-01', '2027-02-01']) {
      await page.clock.setFixedTime(new Date(`${date}T10:00:00`));
      await page.reload();
      await expect(decor(page).host).toHaveCount(1);
      await expect(decor(page).notice).toBeHidden();
    }
  });

  test('appears at midnight on its first day, and closing it leaves nothing', async ({ page }) => {
    await page.route('**/decor.config.json', (route) => route.fulfill({ json: general({ from: '2027-05-02' }) }));
    await page.clock.install({ time: new Date('2027-05-01T23:59:00') });
    await page.goto(SITE);
    await expect(decor(page).host).toHaveCount(1);
    await expect(decor(page).host).toBeHidden();
    await page.clock.fastForward('01:30');
    await expect(words(page)).toHaveText('Free delivery');
    await decor(page).notice.getByRole('button').click();
    await expect(decor(page).host).toBeHidden();
  });

  test('that is over adds nothing to the page', async ({ page }) => {
    await visit(page, { date: '2027-05-01', config: general({ until: '2027-04-30' }) });
    await expectNothing(page);
  });
});
