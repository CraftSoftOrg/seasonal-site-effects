import { expect, type Locator, type Page } from '@playwright/test';

export const SITE = 'http://localhost:4312/';
export const OCCASIONS = ['tet', 'midAutumn', 'christmas', 'spring', 'summer', 'autumn', 'winter'] as const;

/** Playwright looks inside open shadow roots, so these work like ordinary selectors. */
export const decor = (page: Page) => {
  const host = page.locator('[data-seasonal-decor]');
  return {
    host,
    canvas: host.locator('canvas'),
    pieces: (side?: string): Locator => host.locator(side ? `.piece[data-side=${side}]` : '.piece'),
    button: host.locator('button.toggle'),
    notice: host.locator('.notice'),
  };
};

export interface Visit {
  config?: unknown;
  /** The visitor's date. */
  date?: string;
  path?: string;
  waitUntil?: 'load' | 'commit';
}

/** Opens the sample website with a config and a date. */
export async function visit(page: Page, { config, date = '2027-12-20', path = '', waitUntil }: Visit = {}): Promise<string[]> {
  const messages: string[] = [];
  page.on('console', (message) => {
    if (message.text().startsWith('[seasonal-site-effects]')) messages.push(message.text());
  });
  await page.clock.setFixedTime(new Date(`${date}T10:00:00`));
  if (config !== undefined) {
    const body = typeof config === 'string' ? config : JSON.stringify(config);
    await page.route('**/decor.config.json', (route) => route.fulfill({ contentType: 'application/json', body }));
  }
  await page.goto(SITE + path, { waitUntil });
  return messages;
}

export async function expectNothing(page: Page): Promise<void> {
  // Long enough for a wrong decoration to appear.
  await page.waitForTimeout(500);
  await expect(decor(page).host).toHaveCount(0);
}

/** Share of pixels that something is drawn on, for a part of the canvas given as shares of its size. */
export const painted = (page: Page, [left, top, right, bottom]: [number, number, number, number]) =>
  decor(page).canvas.evaluate(
    (element, area) => {
      const canvas = element as HTMLCanvasElement;
      const [x, y] = [Math.floor(area[0]! * canvas.width), Math.floor(area[1]! * canvas.height)];
      const [w, h] = [Math.floor(area[2]! * canvas.width) - x, Math.floor(area[3]! * canvas.height) - y];
      const { data } = canvas.getContext('2d')!.getImageData(x, y, w, h);
      let count = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i]! > 8) count += 1;
      return count / (w * h);
    },
    [left, top, right, bottom],
  );
