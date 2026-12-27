import { expect, test } from '@playwright/test';

test('stars move and never block clicks', async ({ page }) => {
  await page.goto('http://localhost:4311/?count=400');
  const layer = page.locator('#layer');
  await expect(layer).toBeAttached();
  const before = await layer.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  await expect.poll(() => layer.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())).not.toBe(before);
  const button = page.locator('article button').first();
  await button.click();
  await expect(button).toHaveText('Đã bấm');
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
