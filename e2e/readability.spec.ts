import { expect, test } from '@playwright/test';
import { OCCASIONS, decor, visit } from './site.js';

const SCREENS = { computer: { width: 1280, height: 720 }, phone: { width: 375, height: 700 } };

for (const id of OCCASIONS) {
  for (const [screen, size] of Object.entries(SCREENS)) test(`NFR-010: ${id} keeps text readable on a ${screen}`, async ({ page }, info) => {
    await page.setViewportSize(size);
    await visit(page, { path: `?decor-preview=${id}` });
    await expect(decor(page).canvas).toHaveCount(1);
    const result = await page.evaluate(async () => {
      type Color = [number, number, number];
      const root = document.querySelector('[data-seasonal-decor]')!.shadowRoot!;
      const canvas = root.querySelector('canvas')!;
      const opacity = Number(getComputedStyle(root.querySelector('.layer')!).opacity);
      const parse = (color: string) => color.match(/[\d.]+/g)!.map(Number);
      const background = (element: Element | null): Color => {
        for (let e = element; e; e = e.parentElement) {
          const [r, g, b, a = 1] = parse(getComputedStyle(e).backgroundColor);
          if (a === 1) return [r!, g!, b!];
        }
        return [255, 255, 255];
      };
      const linear = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
      const luminance = ([r, g, b]: Color) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
      const contrast = (a: Color, b: Color) => {
        const [x, y] = [luminance(a), luminance(b)];
        return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
      };
      const texts = [...document.querySelectorAll('strong, a, h1, h2, p, b, button, label')]
        .map((element) => ({
          rect: element.getBoundingClientRect(),
          color: parse(getComputedStyle(element).color).slice(0, 3) as Color,
          back: background(element),
        }))
        .filter(({ rect }) => rect.width > 0 && rect.top >= 0 && rect.bottom <= innerHeight);
      const clean = Math.min(...texts.map(({ color, back }) => contrast(color, back)));
      let [lowest, covered] = [Infinity, 0];
      const ratio = canvas.width / innerWidth;
      // Pieces fly at random: after 20 frames, wait on until one has crossed a text, for 15 seconds at most.
      for (let frame = 0; frame < 20 || (covered === 0 && frame < 100); frame += 1) {
        await new Promise((resolve) => setTimeout(resolve, 150));
        for (const { rect, color, back } of texts) {
          const { data } = canvas
            .getContext('2d')!
            .getImageData(rect.left * ratio, rect.top * ratio, Math.max(1, rect.width * ratio), Math.max(1, rect.height * ratio));
          for (let i = 0; i < data.length; i += 4) {
            const alpha = (data[i + 3]! / 255) * opacity;
            if (alpha === 0) continue;
            covered += 1;
            // The particle covers the letter and the page behind it.
            const mix = (under: Color) => under.map((v, k) => v * (1 - alpha) + data[i + k]! * alpha) as Color;
            lowest = Math.min(lowest, contrast(mix(color), mix(back)));
          }
        }
      }
      return { clean, lowest, covered };
    });
    const text = `${id} on a ${screen}: lowest contrast ${result.lowest.toFixed(2)}, without decoration ${result.clean.toFixed(2)}, ${result.covered} covered points`;
    info.annotations.push({ type: 'measured', description: text });
    console.log(`[${info.project.name}] ${text}`);
    expect(result.covered).toBeGreaterThan(0);
    expect(result.lowest).toBeGreaterThanOrEqual(4.5);
  });

  test(`NFR-011: ${id} does not flash, even fast and dense`, async ({ page }, info) => {
    const style = { opacity: 100, density: 'high', speed: 'fast', size: 'large', frameSides: ['top', 'right', 'bottom', 'left'] };
    await visit(page, { config: { version: 1, style }, path: `?decor-preview=${id}` });
    await expect(decor(page).canvas).toHaveCount(1);
    const flashes = await page.evaluate(async () => {
      const canvas = document.querySelector('[data-seasonal-decor]')!.shadowRoot!.querySelector('canvas')!;
      // Average brightness of squares of about 64 px, on a white and on a black page.
      // Halving step by step averages every pixel; shrinking at once would skip most of them in some browsers.
      // The canvas has more pixels than the page on a sharp screen; one more halving keeps the squares the same size there.
      const sizes = [2, 4, 8, 16, 32, 64, 128].filter((by) => by <= 64 * devicePixelRatio);
      const steps = sizes.map((by) => {
        const step = document.createElement('canvas');
        step.width = Math.ceil(canvas.width / by);
        step.height = Math.ceil(canvas.height / by);
        return step.getContext('2d', { willReadFrequently: by === sizes.at(-1) })!;
      });
      const small = steps.at(-1)!.canvas;
      const context = steps.at(-1)!;
      const linear = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
      const tracks = new Map<string, { extreme: number; direction: number; changes: number[] }>();
      const begin = document.timeline.currentTime as number;
      let worst = 0;
      for (let time = 0; time < 4000; time = (document.timeline.currentTime as number) - begin) {
        await new Promise(requestAnimationFrame);
        for (const page of ['#fff', '#000']) {
          let source = canvas;
          for (const step of steps) {
            step.fillStyle = page;
            step.fillRect(0, 0, step.canvas.width, step.canvas.height);
            step.drawImage(source, 0, 0, source.width / 2, source.height / 2);
            source = step.canvas;
          }
          const { data } = context.getImageData(0, 0, small.width, small.height);
          for (let i = 0; i < data.length; i += 4) {
            const light = 0.2126 * linear(data[i]!) + 0.7152 * linear(data[i + 1]!) + 0.0722 * linear(data[i + 2]!);
            const track = tracks.get(page + i) ?? { extreme: light, direction: 0, changes: [] };
            tracks.set(page + i, track);
            const step = light - track.extreme;
            // A change of 10% in the opposite direction counts; going further the same way does not.
            if (Math.abs(step) >= 0.1 && Math.sign(step) !== track.direction) {
              track.direction = Math.sign(step);
              track.changes = [...track.changes.filter((change) => time - change < 1000), time];
              track.extreme = light;
              worst = Math.max(worst, Math.floor(track.changes.length / 2));
            } else if (step * track.direction > 0) track.extreme = light;
          }
        }
      }
      return worst;
    });
    const text = `${id}: at most ${flashes} flashes per second in any 64 px square`;
    info.annotations.push({ type: 'measured', description: text });
    console.log(`[${info.project.name}] ${text}`);
    expect(flashes).toBeLessThanOrEqual(3);
  });
}

test('NFR-004: the decoration adds at most 100 ms to the largest paint', async ({ page, browserName }, info) => {
  test.skip(browserName !== 'chromium', 'only Chromium reports this value for every page');
  const measure = async (mode: string) => {
    const times: number[] = [];
    await page.unrouteAll();
    await page.route('**/decor.config.json', (route) => route.fulfill({ json: { version: 1, mode, ...(mode === 'fixed' ? { fixedOccasion: 'tet' } : {}) } }));
    for (let i = 0; i < 5; i += 1) {
      await page.goto('http://localhost:4312/');
      await page.waitForTimeout(700);
      times.push(
        await page.evaluate(
          () =>
            new Promise<number>((resolve) =>
              new PerformanceObserver((list) => resolve(list.getEntries().at(-1)!.startTime)).observe({ type: 'largest-contentful-paint', buffered: true }),
            ),
        ),
      );
    }
    return times.sort((a, b) => a - b)[2]!;
  };
  const without = await measure('off');
  const withDecoration = await measure('fixed');
  console.log(`[${info.project.name}] largest paint: ${without.toFixed(0)} ms without, ${withDecoration.toFixed(0)} ms with`);
  expect(withDecoration - without).toBeLessThanOrEqual(100);
});
