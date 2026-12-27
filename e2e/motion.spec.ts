import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const text = JSON.parse(readFileSync('spikes/motion/src/vi.json', 'utf8'));

const setHidden = (page: Page, hidden: boolean) =>
  page.evaluate((value) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);

test('stars move and never block clicks', async ({ page }) => {
  await page.goto('http://localhost:4311/?count=400');
  const layer = page.locator('#layer');
  await expect(layer).toBeAttached();
  const before = await layer.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  await expect.poll(() => layer.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())).not.toBe(before);
  const button = page.locator('article button').first();
  await button.click();
  await expect(button).toHaveText(text.clicked);
});

test('exports three runs', async ({ page }) => {
  await page.goto('http://localhost:4311/?seconds=1');
  await page.locator('#device').fill('Test device');
  await page.locator('#measure').click();
  await expect(page.locator('#output')).toBeVisible({ timeout: 15_000 });
  const result = JSON.parse(await page.locator('#result').inputValue());
  expect(result.device).toBe('Test device');
  expect(result.runs.map((run: { run: string }) => run.run)).toEqual(['noEffect', 'effect', 'adaptiveEffect']);
  for (const run of result.runs) expect(run.averageFps).toBeGreaterThan(0);
  const [none, effect] = result.runs;
  expect(none.particlesAtStart).toBe(0);
  expect(effect.particlesAtEnd).toBe(effect.particlesAtStart);
});

test('demo mode hides the measuring panel and keeps the stars', async ({ page }) => {
  await page.goto('http://localhost:4311/?demo');
  await expect(page.locator('#layer')).toBeAttached();
  await expect(page.locator('#panel')).toBeHidden();
});

test('an interrupted measurement stops scrolling when the page comes back', async ({ page }) => {
  await page.goto('http://localhost:4311/?seconds=20');
  await page.locator('#measure').click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(50);
  // Hide and show in one task, so the pending frame fires on a visible page like it does on a phone.
  await page.evaluate(() => {
    for (const hidden of [true, false]) {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
      document.dispatchEvent(new Event('visibilitychange'));
    }
  });
  await expect(page.locator('#status')).toHaveText(text.interrupted);
  const stopped = await page.evaluate(() => scrollY);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => scrollY)).toBe(stopped);
});

test('a hidden page reports the interruption and allows a new measurement', async ({ page }) => {
  await page.goto('http://localhost:4311/?seconds=1');
  await page.locator('#measure').click();
  await setHidden(page, true);
  await expect(page.locator('#status')).toHaveText(text.interrupted);
  await setHidden(page, false);
  await page.locator('#measure').click();
  await expect(page.locator('#status')).toHaveText(text.done, { timeout: 15_000 });
});

test('a slow device ends the adaptive run with fewer stars', async ({ page }) => {
  await page.addInitScript(() => {
    window.requestAnimationFrame = (callback) => window.setTimeout(() => callback(performance.now()), 60);
    window.cancelAnimationFrame = (id) => window.clearTimeout(id);
  });
  await page.goto('http://localhost:4311/?seconds=3&count=60');
  await page.locator('#measure').click();
  await expect(page.locator('#output')).toBeVisible({ timeout: 20_000 });
  const { runs } = JSON.parse(await page.locator('#result').inputValue());
  expect(runs[1].particlesAtEnd).toBe(60);
  expect(runs[2].particlesAtEnd).toBeLessThan(60);
  // Too little time is left after the last reduction to judge the settled rate.
  expect(runs[2].settledFps).toBeNull();
});

test('the settled rate leaves out the time spent reducing stars', async ({ page }) => {
  // Simulated device: a frame takes 60 ms while more than 30 stars are drawn, otherwise 16 ms.
  await page.addInitScript(() => {
    let now = 0;
    let drawn = 0;
    let nextId = 0;
    let queue = new Map<number, FrameRequestCallback>();
    const drawImage = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (...args: unknown[]) {
      drawn += 1;
      return Reflect.apply(drawImage, this, args);
    };
    const tick = () => {
      now += drawn > 30 ? 60 : 16;
      drawn = 0;
      const callbacks = queue;
      queue = new Map();
      for (const callback of callbacks.values()) callback(now);
    };
    window.requestAnimationFrame = (callback) => {
      if (queue.size === 0) setTimeout(tick, 0);
      queue.set(++nextId, callback);
      return nextId;
    };
    window.cancelAnimationFrame = (id) => void queue.delete(id);
  });
  await page.goto('http://localhost:4311/?seconds=10&count=60');
  await page.locator('#measure').click();
  await expect(page.locator('#output')).toBeVisible({ timeout: 25_000 });
  const { runs } = JSON.parse(await page.locator('#result').inputValue());
  expect(runs[1].settledFps).toBeLessThan(20);
  expect(runs[2].averageFps).toBeLessThan(60);
  expect(runs[2].settledFps).toBeGreaterThan(60);
});
