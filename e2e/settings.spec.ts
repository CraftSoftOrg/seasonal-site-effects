import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { SITE, decor } from './site.js';

const URL_SETTINGS = SITE + 'setting/';
const vi = JSON.parse(readFileSync('apps/settings/src/vi.json', 'utf8')) as Record<string, string>;
const en = JSON.parse(readFileSync('apps/settings/src/en.json', 'utf8')) as Record<string, string>;

test.use({ locale: 'vi-VN' });

const preview = (page: Page) => page.frameLocator('iframe');
const shown = (page: Page) => preview(page).locator('[data-seasonal-decor]');
const pick = (page: Page, group: string, option: string) =>
  page.getByRole('group', { name: group, exact: true }).locator('label').filter({ has: page.getByText(option, { exact: true }) }).click();
const text = (page: Page) => page.locator('#config').inputValue();
const settings = async (page: Page) => JSON.parse(await text(page));
const slide = (page: Page, value: number) => page.getByLabel(vi.opacity!).fill(String(value));

const openPart = (page: Page, part: 'decoration' | 'banner') => page.getByRole('tab', { name: vi[`part.${part}`]! }).click();
/** Opens the banner of one occasion. */
async function openBanner(page: Page, name = 'Tết'): Promise<void> {
  await openPart(page, 'banner');
  await pick(page, vi['banner.when']!, name);
}

async function open(page: Page, date = '2026-12-27'): Promise<void> {
  await page.clock.setFixedTime(new Date(`${date}T10:00:00`));
  await page.goto(URL_SETTINGS);
  await expect(shown(page)).toHaveCount(1);
}

test('FR-027: a change shows in the preview at once', async ({ page }) => {
  await open(page);
  // Christmas 2026 is over on this date, so Tet comes next.
  await expect(shown(page)).toHaveAttribute('data-seasonal-decor', 'tet');
  await slide(page, 25);
  await expect(shown(page).locator('.layer')).toHaveCSS('opacity', '0.25');
  await page.getByRole('button', { name: /Trung thu/ }).click();
  await expect(shown(page)).toHaveAttribute('data-seasonal-decor', 'midAutumn');
});

test('NFR-005: the preview follows within 100 ms', async ({ page }) => {
  await open(page);
  await expect(shown(page).locator('.piece')).not.toHaveCount(0);
  const times = await page.evaluate(async () => {
    const slider = document.querySelector<HTMLInputElement>('[data-field=opacity] input')!;
    const inner = document.querySelector('iframe')!.contentDocument!;
    const layer = inner.querySelector('[data-seasonal-decor]')!.shadowRoot!.querySelector<HTMLElement>('.layer')!;
    const results: number[] = [];
    // A native timer: the test clock is frozen.
    const clock = () => document.timeline.currentTime as number;
    for (const value of [10, 40, 70, 20, 50]) {
      const start = clock();
      slider.value = String(value);
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      while (layer.style.opacity !== String(value / 100)) await new Promise(requestAnimationFrame);
      results.push(clock() - start);
    }
    return results;
  });
  // The middle of five: one pause of a busy machine says nothing about the page.
  const median = times.sort((a, b) => a - b)[2];
  expect(median, `all times in ms: ${times.join(', ')}`).toBeLessThan(100);
});

test('FR-021 and FR-022: every setting reaches the copied text, shared or for one occasion', async ({ page }) => {
  await open(page);
  await pick(page, vi.density!, vi['density.medium']!);
  await pick(page, vi.speed!, vi['speed.fast']!);
  await pick(page, vi.size!, vi['size.large']!);
  await pick(page, vi.area!, vi['area.edge']!);
  await page.getByLabel(vi.edgeWidth!).fill('30');
  await pick(page, vi.frameSides!, vi['side.left']!);
  await page.getByRole('switch', { name: vi.showOnMobile }).click();
  await pick(page, vi.corner!, vi['corner.top-left']!);
  await page.getByRole('button', { name: /Tết/ }).click();
  await pick(page, vi.scope!, 'Chỉ Tết');
  await pick(page, vi.density!, vi['density.high']!);
  await page.getByRole('switch', { name: vi.motion }).click();
  const config = await settings(page);
  expect(config.style).toMatchObject({
    density: 'medium', speed: 'fast', size: 'large', area: 'edge', edgeWidth: 30, frameSides: ['top', 'left'], showOnMobile: false, motion: true,
  });
  expect(config.visitorToggle).toEqual({ visible: true, corner: 'top-left' });
  expect(config.occasions.tet.style).toEqual({ density: 'high', motion: false });
  await page.getByRole('button', { name: 'Bỏ chỉnh riêng của Tết' }).click();
  expect((await settings(page)).occasions.tet.style).toBeUndefined();
});

test('FR-028: backgrounds, screen sizes and a private screenshot', async ({ page }) => {
  await open(page);
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.method() + ' ' + request.url()));
  await pick(page, vi.background!, vi['background.dark']!);
  await expect(preview(page).locator('html')).toHaveAttribute('data-background', 'dark');
  await pick(page, vi.device!, vi['device.phone']!);
  expect(await preview(page).locator('html').evaluate(() => innerWidth)).toBe(375);
  await pick(page, vi.background!, vi['background.image']!);
  await page.getByLabel(vi['image.choose']!).setInputFiles({ name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('no') });
  await expect(page.getByText(vi['image.broken']!)).toBeVisible();
  const buffer = await page.locator('h1').screenshot();
  await page.getByLabel(vi['image.choose']!).setInputFiles({ name: 'site.png', mimeType: 'image/png', buffer });
  await expect(preview(page).locator('.screenshot img')).toBeVisible();
  await expect(page.getByText(vi['image.broken']!)).toHaveCount(0);
  await expect(shown(page).locator('canvas')).toHaveCount(1);
  expect(requests.filter((request) => !/^GET (blob:|data:|http:\/\/localhost:4312\/)/.test(request))).toEqual([]);
});

test('FR-029: the copied settings make the website look like the preview', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (value: string) => Object.assign(window, { copied: value }) } });
  });
  await open(page);
  await page.getByRole('button', { name: /Trung thu/ }).click();
  await slide(page, 35);
  await pick(page, vi.mode!, vi['mode.fixed']!);
  await page.getByRole('button', { name: vi.copy }).click();
  await expect(page.getByText(vi.copied!)).toBeVisible();
  await expect(page.getByText(vi['guide.hosting.1']!)).toBeInViewport();
  const copied = await page.evaluate(() => (window as unknown as { copied: string }).copied);
  expect(copied).toBe(await text(page));

  await page.route('**/decor.config.json', (route) => route.fulfill({ contentType: 'application/json', body: copied }));
  await page.goto(SITE);
  await expect(decor(page).host).toHaveAttribute('data-seasonal-decor', 'midAutumn');
  await expect(decor(page).host.locator('.layer')).toHaveCSS('opacity', '0.35');
});

test('FR-029: the text is selected when the browser refuses to copy', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await open(page);
  await page.getByRole('button', { name: vi.copy }).click();
  await expect(page.locator('#config')).toBeFocused();
  const selected = await page.locator('#config').evaluate((area: HTMLTextAreaElement) => area.selectionEnd - area.selectionStart);
  expect(selected).toBe((await text(page)).length);
});

test('FR-030: old settings open again, wrong ones are explained and change nothing', async ({ page }) => {
  await open(page);
  await slide(page, 45);
  const before = await text(page);
  await page.getByRole('button', { name: vi.paste }).click();
  const area = page.getByRole('textbox', { name: vi['paste.field'], exact: true });
  const apply = page.getByRole('button', { name: vi['paste.apply'], exact: true });
  await area.fill('{ "version": 1');
  await apply.click();
  await expect(page.getByText(vi['paste.notJson']!)).toBeVisible();
  await area.fill('{ "version": 1, "style": { "opacity": 150, "colour": "red" } }');
  await apply.click();
  await expect(page.getByText('style.opacity: vượt giới hạn, gần nhất là 100')).toBeVisible();
  await expect(page.getByText('style.colour: không có mục này')).toBeVisible();
  expect(await text(page)).toBe(before);
  await area.fill('{ "version": 1, "style": { "opacity": 33, "size": "small" }, "occasions": { "tet": { "daysBefore": 3 } } }');
  await apply.click();
  await expect(page.getByText(vi['paste.done']!)).toBeVisible();
  await expect(page.getByLabel(vi.opacity!)).toHaveValue('33');
  await expect(page.getByRole('group', { name: vi.size }).getByRole('radio', { name: 'Nhỏ' })).toBeChecked();
  await page.getByRole('button', { name: /Tết/ }).click();
  await expect(page.getByLabel(vi.daysBefore!)).toHaveValue('3');
  await page.getByRole('button', { name: vi.undo }).click();
  expect(await text(page)).toBe(before);
});

test('FR-031, FR-032 and FR-034: draft and language are remembered, defaults come back', async ({ page }) => {
  await open(page);
  const defaults = await text(page);
  await slide(page, 45);
  await pick(page, vi.language!, 'English');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.title!);
  await expect(preview(page).getByText(en['sample.title']!)).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.title!);
  await expect(page.getByLabel(en.opacity!)).toHaveValue('45');
  await page.getByRole('button', { name: en.reset }).click();
  expect(await text(page)).toBe(defaults);
  await page.getByRole('button', { name: en.undo }).click();
  await expect(page.getByLabel(en.opacity!)).toHaveValue('45');
});

test('FR-032: undo restores the chosen occasion and never discards a newer change', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /Trung thu/ }).click();
  await pick(page, vi.mode!, vi['mode.fixed']!);
  const undo = page.getByRole('button', { name: vi.undo });
  await page.getByRole('button', { name: vi.reset }).click();
  await page.getByRole('button', { name: /Noel/ }).click();
  await undo.click();
  await expect(page.getByRole('button', { name: /Trung thu/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(shown(page)).toHaveAttribute('data-seasonal-decor', 'midAutumn');
  await page.getByRole('button', { name: vi.reset }).click();
  await slide(page, 33);
  await expect(undo).toHaveCount(0);
  await expect(page.getByLabel(vi.opacity!)).toHaveValue('33');
});

test('the preview shows changes again after its visitor button was tried', async ({ page }) => {
  await open(page);
  await shown(page).locator('button.toggle').click();
  await expect(shown(page).locator('.piece')).toHaveCount(0);
  await slide(page, 45);
  await expect(shown(page).locator('.piece')).not.toHaveCount(0);
});

test('FR-047: seasons have their own group, can be tried while off, and reach the copied text', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('group', { name: vi.holidays }).getByRole('button')).toHaveCount(3);
  const seasons = page.getByRole('group', { name: vi.seasons });
  await expect(seasons.getByRole('button')).toHaveCount(4);
  for (const id of ['spring', 'summer', 'autumn', 'winter']) {
    const name = vi[`occasion.${id}`]!;
    await seasons.getByRole('button', { name: vi[`leaf.${id}`] }).click();
    await expect(shown(page)).toHaveAttribute('data-seasonal-decor', id);
    await expect(page.getByText(`${name} đang tắt nên`)).toBeVisible();
    await page.getByRole('switch', { name: `Hiện ${name} trên website` }).click();
    await expect(page.getByText(`${name} đang tắt nên`)).toHaveCount(0);
    expect((await settings(page)).occasions[id].enabled).toBe(true);
  }
  // Winter 2026 is running on this date and ends with February.
  await expect(page.locator('#period')).toHaveText('Lần tới: 01/12/2026 đến 28/02/2027');
  await page.getByLabel(vi.daysAfter!).fill('200');
  await page.getByLabel(vi.daysAfter!).blur();
  await expect(page.getByLabel(vi.daysAfter!)).toHaveValue('91');
});

test('FR-051: a notice is written for one occasion, previewed and copied', async ({ page }) => {
  await open(page);
  const words = 'Shop nghỉ Tết từ 28 đến mùng 6';
  const notice = shown(page).locator('.notice');
  await openBanner(page);
  await expect(notice).toBeHidden();
  await expect(page.getByLabel(vi['message.until']!)).toBeHidden();
  await page.getByLabel(vi['message.text']!, { exact: true }).fill(words);
  await expect(notice.locator('span')).toHaveText(words);
  await pick(page, vi['message.countdown']!, vi['message.countdown.mainDay']!);
  await expect(notice.locator('b')).toHaveText('Còn 41 ngày');
  await expect(page.getByText('Ngày chính: 06/02/2027.')).toBeVisible();
  await pick(page, vi['message.position']!, vi['message.position.top']!);
  await expect(notice).toHaveAttribute('data-position', 'top');

  await expect(page.getByText(vi['message.countdown.until']!, { exact: true })).toBeHidden();
  await page.getByLabel(vi['message.until']!).fill('2027-02-03');
  await pick(page, vi['message.countdown']!, vi['message.countdown.until']!);
  await expect(notice.locator('b')).toHaveText('Còn 39 ngày');
  expect((await settings(page)).occasions.tet.notice).toEqual({ text: words, until: '2027-02-03', countdown: 'until', position: 'top', color: '', opacity: 100, textSize: 'medium' });
  expect((await settings(page)).occasions.christmas.notice).toBeUndefined();

  // Closing it in the preview is only a trial.
  await notice.getByRole('button').click();
  await expect(notice).toBeHidden();
  await pick(page, vi['message.textSize']!, vi['size.large']!);
  await expect(notice).toBeVisible();

  await pick(page, vi['banner.when']!, 'Trung thu');
  await expect(notice).toBeHidden();
  await expect(page.getByLabel(vi['message.text']!, { exact: true })).toHaveValue('');
});

test('FR-055: the look of a notice is set, previewed, copied and warned about', async ({ page }) => {
  await open(page);
  const notice = shown(page).locator('.notice');
  const strength = page.getByLabel(vi['message.opacity']!);
  const picker = page.getByLabel(vi['message.color.pick']!);
  await openBanner(page);
  await expect(strength).toBeHidden();
  await page.getByLabel(vi['message.text']!, { exact: true }).fill('Sale');
  await expect(notice).toHaveCSS('background-color', 'rgb(179, 32, 42)');

  await expect(picker).toBeHidden();
  await pick(page, vi['message.color']!, vi['message.color.own']!);
  await expect(picker).toHaveValue('#b3202a');
  await picker.fill('#ffee99');
  await expect(notice).toHaveCSS('background-color', 'rgb(255, 238, 153)');
  await expect(notice).toHaveCSS('color', 'rgb(0, 0, 0)');

  await expect(page.getByText(vi['message.position.phone']!)).toBeHidden();
  await pick(page, vi['message.position']!, vi['message.position.bottom-right']!);
  await expect(page.getByText(vi['message.position.phone']!)).toBeVisible();
  await pick(page, vi['message.textSize']!, vi['size.large']!);
  await expect(notice).toHaveCSS('font-size', '18px');

  // Next to the visitor button, and back in the corner without it.
  const inset = () => notice.evaluate((bar) => getComputedStyle(bar).right);
  await expect.poll(inset).toBe('58px');
  await openPart(page, 'decoration');
  await page.getByRole('switch', { name: vi.visible }).click();
  await expect.poll(inset).toBe('12px');
  await page.getByRole('switch', { name: vi.visible }).click();
  await pick(page, vi.corner!, vi['corner.top-left']!);
  await expect.poll(inset).toBe('12px');
  await openPart(page, 'banner');

  const warning = page.getByText('nền banner quá trong (Tết)');
  await expect(warning).toHaveCount(0);
  await strength.fill('40');
  await expect(warning).toBeVisible();
  await expect(notice).toHaveCSS('background-color', 'rgba(255, 238, 153, 0.4)');
  expect((await settings(page)).occasions.tet.notice).toEqual({ text: 'Sale', until: '', countdown: 'none', position: 'bottom-right', color: '#ffee99', opacity: 40, textSize: 'large' });
  await strength.fill('100');
  await expect(warning).toHaveCount(0);

  await pick(page, vi['message.color']!, vi['message.color.usual']!);
  await expect(notice).toHaveCSS('background-color', 'rgb(179, 32, 42)');
  expect((await settings(page)).occasions.tet.notice.color).toBe('');
  await pick(page, vi['message.color']!, vi['message.color.own']!);
  await expect(picker).toHaveValue('#ffee99');
  expect((await settings(page)).occasions.christmas.notice).toBeUndefined();
});

test('FR-051: the page says when a notice is over, or ends too early', async ({ page }) => {
  await open(page);
  await openBanner(page);
  await page.getByLabel(vi['message.text']!, { exact: true }).fill('Sale');
  await page.getByLabel(vi['message.until']!).fill('2026-12-26');
  await expect(page.getByText('Banner đã hết hạn ngày 26/12/2026')).toBeVisible();
  await expect(shown(page).locator('.notice')).toBeHidden();
  await page.getByLabel(vi['message.until']!).fill('2027-01-10');
  await expect(page.getByText('Banner hết hạn ngày 10/01/2027, trước khi Tết bắt đầu')).toBeVisible();
  await page.getByLabel(vi['message.until']!).fill('');
  await expect(page.getByText('Banner hết hạn')).toHaveCount(0);
});

test('FR-051: undo is still there after looking into the message, and a year can be typed', async ({ page }) => {
  await open(page);
  await slide(page, 25);
  await page.getByRole('button', { name: vi.reset, exact: true }).click();
  await openBanner(page);
  await page.getByLabel(vi['message.text']!, { exact: true }).click();
  await page.getByRole('button', { name: vi.undo, exact: true }).click();
  expect((await settings(page)).style.opacity).toBe(25);

  await page.getByLabel(vi['message.text']!, { exact: true }).fill('Sale');
  const until = page.getByLabel(vi['message.until']!);
  for (const early of ['0002-02-03', '0202-02-03', '20277-02-03']) {
    await until.evaluate((input, value) => {
      (input as HTMLInputElement).value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }, early);
    expect((await settings(page)).occasions.tet.notice.until).toBe('');
  }
  await openPart(page, 'decoration');
  await page.getByRole('switch', { name: vi.motion }).click();
  await page.getByRole('switch', { name: vi.frame, exact: true }).click();
  await expect(shown(page).locator('.notice')).toBeVisible();
  await expect(page.getByText(vi['notice.empty']!)).toBeVisible();
});

test('FR-051: a long message with emoji from old settings can still be edited', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: vi.paste, exact: true }).click();
  await page.getByRole('textbox', { name: vi['paste.field']! }).fill(JSON.stringify({ version: 1, occasions: { tet: { notice: { text: '🎉'.repeat(100) } } } }));
  await page.getByRole('button', { name: vi['paste.apply'], exact: true }).click();
  await openBanner(page);
  await page.getByLabel(vi['message.text']!, { exact: true }).click();
  await page.keyboard.press('End');
  await page.keyboard.press('Backspace');
  await page.getByLabel(vi['message.text']!, { exact: true }).blur();
  expect([...(await settings(page)).occasions.tet.notice.text]).toHaveLength(99);
});

test('FR-053: the opening frame can be tried by scrolling the preview', async ({ page }) => {
  await open(page);
  await page.getByRole('switch', { name: vi.bloom }).click();
  await expect(page.getByText(vi['notice.scroll']!)).toBeVisible();
  const layer = shown(page).locator('.layer');
  await expect(layer).toHaveAttribute('data-bloom', '0');
  await page.locator('iframe').hover();
  await page.mouse.wheel(0, 3000);
  await expect(layer).toHaveAttribute('data-bloom', '8');
  expect((await settings(page)).style.bloom).toBe(true);
});

test('FR-033: a hard to read setting gives a warning and can still be copied', async ({ page }) => {
  await open(page);
  const warning = page.locator('.warning');
  await slide(page, 80);
  await expect(warning).toBeEmpty();
  await slide(page, 81);
  await expect(warning).toContainText(vi['warning.opacity']!);
  await pick(page, vi.density!, vi['density.high']!);
  await expect(warning).toContainText(vi['warning.density']!);
  await expect(page.getByRole('button', { name: vi.copy })).toBeEnabled();
});

test('FR-035: there are steps for each kind of host', async ({ page }) => {
  await open(page);
  for (const host of ['wordpress', 'deploy', 'hosting']) {
    await pick(page, vi['guide.host']!, vi[`guide.${host}`]!);
    await expect(page.locator('.guide li')).toHaveText([1, 2, 3, 4].map((step) => vi[`guide.${host}.${step}`]!));
  }
});

test('FR-036: the real dates follow the number of days', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /Tết/ }).click();
  await expect(page.locator('#period')).toHaveText('Lần tới: 23/01/2027 đến 12/02/2027');
  await page.getByLabel(vi.daysBefore!).fill('10');
  await page.getByLabel(vi.daysAfter!).fill('0');
  await expect(page.locator('#period')).toHaveText('Lần tới: 27/01/2027 đến 06/02/2027');
  await page.getByLabel(vi.daysBefore!).fill('99');
  await page.getByLabel(vi.daysBefore!).blur();
  await expect(page.getByLabel(vi.daysBefore!)).toHaveValue('45');
});

test('the preview says why nothing shows', async ({ page }) => {
  await open(page);
  await pick(page, vi.mode!, vi['mode.off']!);
  await expect(page.getByText(vi['notice.off']!)).toBeVisible();
  await expect(shown(page)).toHaveCount(0);
  await pick(page, vi.mode!, vi['mode.auto']!);
  await page.getByRole('switch', { name: 'Hiện Tết trên website' }).click();
  await expect(page.getByText('Tết đang tắt nên')).toBeVisible();
  await expect(shown(page)).toHaveCount(1);
});

test('NFR-012: the page works with the keyboard alone', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Safari skips buttons on Tab unless the user turns that on in its settings');
  await open(page);
  const reached = new Set<string>();
  for (let i = 0; i < 45; i += 1) {
    await page.keyboard.press('Tab');
    const name = await page.evaluate(() => {
      const element = document.activeElement as HTMLInputElement | null;
      if (!element || element === document.body) return '';
      return element.closest('fieldset')?.querySelector('legend')?.textContent ?? element.labels?.[0]?.textContent ?? element.textContent ?? '';
    });
    reached.add(name.trim());
  }
  const expected = ['language', 'mode', 'daysBefore', 'daysAfter', 'scope', 'opacity', 'motion', 'density', 'speed', 'size', 'area', 'frame', 'frameSides', 'showOnMobile', 'visible', 'corner', 'device', 'background', 'copy', 'paste', 'reset', 'config', 'guide.host'];
  expect(expected.filter((key) => !reached.has(vi[key]!))).toEqual([]);

  await page.getByRole('radio', { name: 'Ít' }).focus();
  await page.keyboard.press('ArrowRight');
  expect((await settings(page)).style.density).toBe('medium');
});

test('no part of the page is wider than a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await open(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.getByLabel(vi.opacity!).scrollIntoViewIfNeeded();
  await expect(page.locator('.stage')).toBeInViewport();
});

test('FR-057: banner and decoration are two separate parts', async ({ page, browserName }) => {
  await open(page);
  const decoration = page.getByRole('tab', { name: vi['part.decoration']! });
  const banner = page.getByRole('tab', { name: vi['part.banner']! });
  await expect(decoration).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByLabel(vi['message.text']!, { exact: true })).toBeHidden();
  await banner.click();
  await expect(page.getByRole('tabpanel', { name: vi['part.banner']! })).toBeVisible();
  await expect(page.getByRole('tabpanel', { name: vi['part.decoration']! })).toHaveCount(0);
  await expect(page.getByLabel(vi.opacity!, { exact: true })).toBeHidden();
  await expect(page.locator('.leaf').first()).toBeHidden();
  if (browserName !== 'webkit') {
    await banner.press('ArrowLeft');
    await expect(decoration).toBeFocused();
    await expect(decoration).toHaveAttribute('aria-selected', 'true');
  }
  // Each part opens at its top.
  await banner.click();
  await page.getByLabel(vi['message.text']!, { exact: true }).fill('Sale');
  await decoration.click();
  await page.locator('.panel').evaluate((panel) => (panel.scrollTop = 500));
  await banner.click();
  expect(await page.locator('.panel').evaluate((panel) => panel.scrollTop)).toBe(0);
});

test('FR-057: the banner for any time is written, previewed and copied', async ({ page }) => {
  await open(page);
  const notice = shown(page).locator('.notice');
  await openPart(page, 'banner');
  await expect(page.getByRole('radio', { name: vi['banner.always']! })).toBeChecked();
  await expect(page.getByLabel(vi['message.from']!)).toBeHidden();
  await page.getByLabel(vi['message.text']!, { exact: true }).fill('Sale');
  await expect(notice.locator('span')).toHaveText('Sale');
  await expect(notice).toHaveCSS('background-color', 'rgb(36, 64, 107)');
  await expect(page.getByText(vi['message.countdown.mainDay']!, { exact: true })).toBeHidden();

  await page.getByLabel(vi['message.from']!).fill('2027-03-01');
  await expect(page.getByText('website bắt đầu hiện banner từ 01/03/2027')).toBeVisible();
  await expect(notice).toBeVisible();
  await page.getByLabel(vi['message.until']!).fill('2027-02-01');
  await expect(page.getByText(vi['banner.reversed']!)).toBeVisible();
  await page.getByLabel(vi['message.until']!).fill('2027-03-31');
  await expect(page.getByText(vi['banner.reversed']!)).toHaveCount(0);
  expect((await settings(page)).banner).toEqual({
    text: 'Sale', from: '2027-03-01', until: '2027-03-31', countdown: 'none', position: 'bottom', color: '', opacity: 100, textSize: 'medium',
  });
  expect((await settings(page)).occasions.tet.notice).toBeUndefined();

  // The one of an occasion takes its place, and each is previewed while it is edited.
  await pick(page, vi['banner.when']!, 'Noel');
  await expect(page.getByLabel(vi['message.text']!, { exact: true })).toHaveValue('');
  await expect(shown(page)).toHaveAttribute('data-seasonal-decor', 'christmas');
  // The banner for any time is over by then.
  await expect(page.getByText('chưa có banner riêng')).toHaveCount(0);
  await page.getByLabel(vi['message.text']!, { exact: true }).fill('Noel sale');
  await expect(notice.locator('span')).toHaveText('Noel sale');
  await pick(page, vi['banner.when']!, vi['banner.always']!);
  await expect(notice.locator('span')).toHaveText('Sale');
  await expect(page.getByText('Có banner riêng thay thế trong dịp: Noel.')).toBeVisible();
});

test('FR-057: the page says when the banner of an occasion does not show, and works without a decoration', async ({ page }) => {
  await open(page);
  const notice = shown(page).locator('.notice');
  await openBanner(page, 'Mùa hạ');
  await page.getByLabel(vi['message.text']!, { exact: true }).fill('Summer');
  await expect(page.getByText('Mùa hạ đang tắt nên website không hiện banner riêng này.')).toBeVisible();
  await expect(notice).toBeVisible();
  // Looking at another banner is not a change to the decoration.
  await openPart(page, 'decoration');
  await expect(shown(page)).toHaveAttribute('data-seasonal-decor', 'tet');

  await pick(page, vi.mode!, vi['mode.off']!);
  await expect(shown(page)).toHaveCount(0);
  await openPart(page, 'banner');
  await pick(page, vi['banner.when']!, vi['banner.always']!);
  await expect(shown(page)).toHaveCount(0);
  await page.getByLabel(vi['message.text']!, { exact: true }).fill('Sale');
  await expect(notice.locator('span')).toHaveText('Sale');
  await expect(shown(page).locator('.piece')).toHaveCount(0);
  await openPart(page, 'decoration');
  await expect(notice).toBeVisible();

  // Beside the banner, the preview has no decoration that is off.
  await pick(page, vi.mode!, vi['mode.auto']!);
  await page.getByRole('button', { name: /Hạ/ }).click();
  await expect(shown(page)).toHaveAttribute('data-seasonal-decor', 'summer');
  await openPart(page, 'banner');
  await expect(shown(page)).toHaveAttribute('data-seasonal-decor', '');
  await expect(notice.locator('span')).toHaveText('Sale');
});
