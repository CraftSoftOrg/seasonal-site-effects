import { expect, test } from '@playwright/test';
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
