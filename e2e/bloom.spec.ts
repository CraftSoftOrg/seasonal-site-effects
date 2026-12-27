import { expect, test, type Page } from '@playwright/test';
import { OCCASIONS, SITE, decor, visit } from './site.js';

const SIDES = ['top', 'right', 'bottom', 'left'];
const config = (style: object = {}) => ({ version: 1, style: { bloom: true, frameSides: SIDES, ...style } });
const layer = (page: Page) => decor(page).host.locator('.layer');
const scrollShare = (page: Page, share: number) =>
  page.evaluate((value) => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * value), share);
/** Length of the pictures on the page: more open flowers, more characters. */
const amount = (page: Page) =>
  decor(page).pieces().evaluateAll((pieces) =>
    pieces.reduce((sum, piece) => sum + (piece.lastElementChild as HTMLElement).style.backgroundImage.length, 0),
  );

for (const id of OCCASIONS) {
  test(`FR-052: the frame of ${id} opens while reading and does not close again`, async ({ page }) => {
    await visit(page, { path: `?decor-preview=${id}`, config: config() });
    await expect(layer(page)).toHaveAttribute('data-bloom', '0');
    const start = await amount(page);
    await scrollShare(page, 0.5);
    await expect(layer(page)).toHaveAttribute('data-bloom', '4');
    const middle = await amount(page);
    await scrollShare(page, 1);
    await expect(layer(page)).toHaveAttribute('data-bloom', '8');
    const end = await amount(page);
    expect(start).toBeLessThan(middle);
    expect(middle).toBeLessThan(end);
    await scrollShare(page, 0);
    await page.waitForTimeout(1000);
    await expect(layer(page)).toHaveAttribute('data-bloom', '8');
    // The pictures of earlier steps are gone.
    for (const count of await decor(page).pieces().evaluateAll((pieces) => pieces.map((piece) => piece.childElementCount))) expect(count).toBe(1);

    await page.unrouteAll();
    await visit(page, { path: `?decor-preview=${id}`, config: config({ bloom: false }) });
    await expect(decor(page).pieces('top')).not.toHaveCount(0);
    expect(await amount(page)).toBe(end);
  });
}

test('FR-052: everything is open at once with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await visit(page, { path: '?decor-preview=tet', config: config() });
  await expect(decor(page).pieces('top')).toHaveCount(2);
  await expect(layer(page)).toHaveAttribute('data-bloom', '8');
});

test('FR-052: everything is open on a page that does not scroll, until the page grows', async ({ page }) => {
  await page.route(SITE + '?decor-preview=tet', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replace('</head>', '<style>main, footer { display: none }</style></head>') });
  });
  await visit(page, { path: '?decor-preview=tet', config: config() });
  await expect(decor(page).pieces('top')).toHaveCount(2);
  await expect(layer(page)).toHaveAttribute('data-bloom', '8');
  await page.addStyleTag({ content: 'main { display: block !important }' });
  await expect(layer(page)).toHaveAttribute('data-bloom', '0');
});

test('FR-052: another address in the same page starts again', async ({ page }) => {
  await visit(page, { path: '?decor-preview=tet', config: config() });
  await expect(layer(page)).toHaveAttribute('data-bloom', '0');
  await scrollShare(page, 1);
  await expect(layer(page)).toHaveAttribute('data-bloom', '8');
  await page.evaluate(() => history.pushState(null, '', '/story'));
  await scrollShare(page, 0);
  await expect(layer(page)).toHaveAttribute('data-bloom', '0');
});
