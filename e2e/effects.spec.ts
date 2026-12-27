import { expect, test } from '@playwright/test';
import { OCCASIONS, SITE, decor, painted, visit } from './site.js';

const preview = (id: string) => `?decor-preview=${id}`;
const withStyle = (style: object) => ({ version: 1, style });
const ART = { tet: 'tet', midAutumn: 'mid-autumn', christmas: 'christmas', spring: 'spring', summer: 'summer', autumn: 'autumn', winter: 'winter' };

for (const id of OCCASIONS) {
  test(`FR-007 and FR-009: ${id} shows its own pictures and downloads no others`, async ({ page }) => {
    const files: string[] = [];
    page.on('request', (request) => files.push(request.url()));
    await visit(page, { path: preview(id) });
    await expect(decor(page).canvas).toHaveCount(1);
    await expect(decor(page).pieces('top')).not.toHaveCount(0);
    await expect.poll(() => painted(page, [0, 0, 1, 1])).toBeGreaterThan(0);
    const art = files.flatMap((url) => /art\/(.+)-\w+\.js/.exec(url)?.[1] ?? []);
    expect(new Set(art)).toEqual(new Set([ART[id]]));
  });

  test(`FR-013 and NFR-013: ${id} does not get in the way`, async ({ page }) => {
    const everything = withStyle({ density: 'high', speed: 'fast', size: 'large', frameSides: ['top', 'right', 'bottom', 'left'] });
    await visit(page, { path: preview(id), config: everything });
    await expect(decor(page).canvas).toHaveCount(1);
    await expect(decor(page).pieces('left')).toHaveCount(1);

    await page.locator('#order').click();
    await expect(page.locator('#ordered')).toHaveText('1');

    // The pixel under a frame piece still belongs to the page.
    const box = (await decor(page).pieces('left').boundingBox())!;
    const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.hasAttribute('data-seasonal-decor'), [
      box.x + box.width / 2,
      box.y + box.height / 2,
    ]);
    expect(hit).toBe(false);

    await page.mouse.move(400, 400);
    await page.mouse.wheel(0, 500);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300);

    await page.locator('#story p').first().click({ clickCount: 3 });
    expect(await page.evaluate(() => String(getSelection()).length)).toBeGreaterThan(50);

    await page.locator('#message').click();
    await page.keyboard.type('xin chao');
    await expect(page.locator('#message')).toHaveValue('xin chao');
  });
}

test('FR-007: the particles move', async ({ page }) => {
  await visit(page);
  await expect(decor(page).canvas).toHaveCount(1);
  const shot = () => decor(page).canvas.evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());
  const before = await shot();
  await page.waitForTimeout(300);
  expect(await shot()).not.toBe(before);
});

test('FR-008: motion and frame are switched separately', async ({ page }) => {
  await visit(page, { path: preview('tet'), config: withStyle({ frame: false }) });
  await expect(decor(page).canvas).toHaveCount(1);
  await expect(decor(page).pieces()).toHaveCount(0);
  await page.unrouteAll();
  await visit(page, { path: preview('tet'), config: withStyle({ motion: false }) });
  await expect(decor(page).pieces('top')).toHaveCount(2);
  await expect(decor(page).canvas).toHaveCount(0);
});

for (const side of ['top', 'right', 'bottom', 'left']) {
  test(`FR-021: the frame can sit on the ${side} edge alone`, async ({ page }) => {
    await visit(page, { config: withStyle({ frameSides: [side] }) });
    await expect(decor(page).pieces(side)).toHaveCount(1);
    await expect(decor(page).pieces()).toHaveCount(1);
  });
}

test('FR-010: stars still move when the lantern pictures fail', async ({ page }) => {
  await page.route('**/mid-autumn-frame.js', (route) => route.abort());
  const messages = await visit(page, { path: preview('midAutumn') });
  await expect(decor(page).canvas).toHaveCount(1);
  await expect.poll(() => messages.length).toBe(1);
  await expect(decor(page).pieces()).toHaveCount(0);
});

test('FR-010: nothing is left on the page when all pictures fail', async ({ page }) => {
  await page.route('**/art/**', (route) => route.abort());
  await visit(page);
  await expect(decor(page).host).toBeHidden();
  await expect(decor(page).button).toBeHidden();
});

test('FR-011: a slow device gets fewer particles', async ({ page }) => {
  // The fake clock replaces frame callbacks too, so it has to be in place first.
  await page.clock.setFixedTime(new Date('2027-12-20T10:00:00'));
  await page.addInitScript(() => {
    const nextFrame = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) => window.setTimeout(() => nextFrame(callback), 60);
    window.cancelAnimationFrame = (id) => window.clearTimeout(id);
  });
  await visit(page, { config: withStyle({ density: 'high' }) });
  const count = async () => Number(await decor(page).canvas.getAttribute('data-particles'));
  await expect(decor(page).canvas).toHaveCount(1);
  const before = await count();
  await expect.poll(count, { timeout: 8000 }).toBeLessThan(before);
});

test('FR-012: nothing is drawn while the tab is hidden', async ({ page }) => {
  await page.addInitScript(() => {
    const counter = { draws: 0 };
    Object.assign(window, { counter });
    const { clearRect } = CanvasRenderingContext2D.prototype;
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      counter.draws += 1;
      clearRect.apply(this, args);
    };
  });
  const draws = () => page.evaluate(() => (window as unknown as { counter: { draws: number } }).counter.draws);
  const setHidden = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await visit(page);
  await expect.poll(draws).toBeGreaterThan(5);
  await setHidden(true);
  const paused = await draws();
  await page.waitForTimeout(400);
  expect(await draws()).toBe(paused);
  await setHidden(false);
  await expect.poll(draws).toBeGreaterThan(paused + 5);
});

test('FR-015: reduced motion keeps only the still frame, also when it is switched on later', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await visit(page);
  await expect(decor(page).pieces('top')).toHaveCount(1);
  await expect(decor(page).canvas).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(decor(page).canvas).toHaveCount(1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(decor(page).canvas).toHaveCount(0);
  await expect(decor(page).pieces('top')).toHaveCount(1);
});

test('FR-016: the visitor choice is remembered and no picture is downloaded while off', async ({ page }) => {
  await visit(page);
  await decor(page).button.click();
  await expect(decor(page).canvas).toHaveCount(0);
  await expect(decor(page).pieces()).toHaveCount(0);
  const files: string[] = [];
  page.on('request', (request) => files.push(request.url()));
  await page.reload();
  await expect(decor(page).button).toBeVisible();
  await page.waitForTimeout(300);
  expect(files.filter((url) => url.includes('/art/'))).toEqual([]);
  await decor(page).button.click();
  await expect(decor(page).canvas).toHaveCount(1);
  await page.reload();
  await expect(decor(page).canvas).toHaveCount(1);
});

test('FR-016: the button works when storage is blocked', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('blocked', 'SecurityError');
      },
    });
  });
  await visit(page);
  await decor(page).button.click();
  await expect(decor(page).canvas).toHaveCount(0);
  await page.reload();
  await expect(decor(page).canvas).toHaveCount(1);
});

test('FR-017: the button can be hidden', async ({ page }) => {
  await visit(page, { config: { version: 1, visitorToggle: { visible: false } } });
  await expect(decor(page).canvas).toHaveCount(1);
  await expect(decor(page).button).toBeHidden();
});

test('FR-018: a narrow screen gets a smaller frame and fewer particles, clear of the text', async ({ page }) => {
  const measure = async () => ({
    // The pieces are replaced when the width changes, so one may be gone while it is being measured.
    height: (await decor(page).pieces('top').first().boundingBox())?.height ?? Infinity,
    count: Number(await decor(page).canvas.getAttribute('data-particles')),
  });
  for (const id of OCCASIONS) {
    await page.setViewportSize({ width: 1280, height: 720 });
    await visit(page, { path: preview(id) });
    await expect(decor(page).canvas).toHaveCount(1);
    await expect(decor(page).pieces('top')).not.toHaveCount(0);
    const wide = await measure();
    await page.setViewportSize({ width: 360, height: 740 });
    await expect.poll(async () => (await measure()).height).toBeLessThan(wide.height);
    const narrow = await measure();
    expect(narrow.count).toBeLessThan(wide.count);
    expect(narrow.height).toBeLessThanOrEqual((await page.locator('header strong').boundingBox())!.y);
  }
});

test('FR-019: assistive technology finds only the button, named in the page language', async ({ page }) => {
  await visit(page);
  await expect(decor(page).canvas).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Tắt hiệu ứng trang trí' })).toBeVisible();
  await expect(decor(page).host.locator('.layer')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.getByRole('img')).toHaveCount(0);
  await visit(page, { path: 'npm/' });
  await expect(page.getByRole('button', { name: 'Turn off decorations' })).toBeVisible();
});

test('FR-020: a dialog sits above the decoration and can be used', async ({ page }) => {
  await visit(page, { config: withStyle({ density: 'high' }) });
  await expect(decor(page).canvas).toHaveCount(1);
  await page.locator('#open-dialog').click();
  await page.locator('#close-dialog').click();
  await expect(page.locator('#cart')).toBeHidden();
});

test('FR-020: a menu below the default order can be raised above the decoration', async ({ page }) => {
  await page.route(SITE, async (route) => {
    const response = await route.fetch();
    const html = (await response.text())
      .replace('src="/package/auto.js"', 'src="/package/auto.js" data-z-index="7"')
      .replace('<body>', '<body><div id="menu" style="position:fixed;inset:0 0 auto;height:60px;z-index:50">Menu</div>');
    await route.fulfill({ response, body: html });
  });
  await visit(page);
  await expect(decor(page).pieces()).not.toHaveCount(0);
  // Let the decoration catch the pointer for a moment, so the browser reports what is on top.
  const top = await decor(page).host.evaluate((host) => {
    host.shadowRoot!.querySelector<HTMLElement>('.layer')!.style.pointerEvents = 'auto';
    const at = (y: number) => document.elementFromPoint(600, y);
    return { menu: at(20)?.id, below: at(300) === host };
  });
  expect(top).toEqual({ menu: 'menu', below: true });
});

for (const [name, css] of Object.entries({
  'hides empty elements': 'div:empty { display: none }',
  'positions every block': 'body > div { position: relative; transform: translateX(50px); opacity: 0.1 }',
  'centres every block': 'body > div { max-width: 700px; margin: 0 auto; padding: 40px }',
})) {
  test(`FR-013: a website whose style ${name} does not disturb the decoration`, async ({ page }) => {
    await page.route('**/style.css', async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, body: (await response.text()) + css });
    });
    await visit(page);
    await expect(decor(page).button).toBeVisible();
    await expect(decor(page).host).toHaveCSS('opacity', '1');
    const [box, size] = [await decor(page).host.boundingBox(), page.viewportSize()!];
    expect(box!.x).toBe(0);
    expect(box!.y).toBe(0);
    // The scrollbar may take some of the width.
    expect(box!.width).toBeGreaterThan(size.width - 20);
    expect(box!.height).toBe(size.height);
  });
}

test('FR-024: a website style cannot bring a hidden decoration back', async ({ page }) => {
  await page.route('**/style.css', (route) => route.fulfill({ contentType: 'text/css', body: 'div { display: flex }' }));
  await visit(page, { config: withStyle({ motion: false, frame: false }) });
  await expect(decor(page).host).toHaveCount(1);
  await expect(decor(page).host).toHaveCSS('display', 'none');
});

test('FR-021: the speed setting changes how fast the pieces fall', async ({ page }) => {
  // With one fixed number all pieces follow the same path, so their common position can be measured.
  await page.addInitScript(() => (Math.random = () => 0.4));
  const fallen = async (speed: string) => {
    await page.unrouteAll();
    await visit(page, { config: withStyle({ speed, frame: false, opacity: 100 }) });
    await expect(decor(page).canvas).toHaveCount(1);
    return decor(page).canvas.evaluate(async (element) => {
      const canvas = element as HTMLCanvasElement;
      const position = () => {
        const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
        let [sum, weight] = [0, 0];
        for (let i = 3; i < data.length; i += 4) {
          sum += data[i]! * Math.floor(i / 4 / canvas.width);
          weight += data[i]!;
        }
        return sum / weight;
      };
      const time = () => document.timeline.currentTime as number;
      const [from, start] = [position(), time()];
      while (time() - start < 800) await new Promise(requestAnimationFrame);
      return ((position() - from) / (time() - start)) * 1000;
    });
  };
  const [slow, fast] = [await fallen('slow'), await fallen('fast')];
  expect(slow).toBeGreaterThan(0);
  expect(fast).toBeGreaterThan(slow * 2);
});

test('FR-021: every motion setting changes the picture', async ({ page }) => {
  const count = async (style: object, id: string = 'christmas') => {
    await page.unrouteAll();
    await visit(page, { path: preview(id), config: withStyle(style) });
    await expect(decor(page).canvas).toHaveCount(1);
    return Number(await decor(page).canvas.getAttribute('data-particles'));
  };
  expect(await count({ density: 'low' })).toBeLessThan(await count({ density: 'high' }));

  const area = async (size: string) => {
    await count({ size, density: 'high' });
    return painted(page, [0, 0, 1, 1]);
  };
  expect(await area('small')).toBeLessThan(await area('large'));

  await count({ opacity: 20 });
  await expect(decor(page).host.locator('.layer')).toHaveCSS('opacity', '0.2');

  await count({ area: 'edge', edgeWidth: 10, density: 'high' });
  await expect.poll(() => painted(page, [0, 0, 1, 1])).toBeGreaterThan(0);
  expect(await painted(page, [0.13, 0.15, 0.87, 0.85])).toBe(0);
});

test('FR-024: no decoration and no button when motion and frame are both off', async ({ page }) => {
  await visit(page, { config: withStyle({ motion: false, frame: false }) });
  await expect(decor(page).host).toBeHidden();
  await expect(decor(page).button).toBeHidden();
});

test('FR-026: showOnMobile hides everything below 768 px only', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await visit(page, { config: withStyle({ showOnMobile: false }) });
  await expect(decor(page).host).toBeHidden();
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(decor(page).canvas).toHaveCount(1);
  await expect(decor(page).host).toBeVisible();
});

test('NFR-004: the decoration does not move the content', async ({ page }) => {
  const layout = () =>
    page.evaluate(() => [document.documentElement.scrollHeight, document.documentElement.scrollWidth, ...[...document.querySelectorAll('main *')].map((element) => element.getBoundingClientRect().top)]);
  await page.route('**/package/**', (route) => route.abort());
  await page.goto(SITE);
  const without = await layout();
  await page.unrouteAll();
  await visit(page, { config: withStyle({ frameSides: ['top', 'right', 'bottom', 'left'] }) });
  await expect(decor(page).pieces()).toHaveCount(4);
  expect(await layout()).toEqual(without);
});

test('NFR-007: a strict security policy still allows the decoration', async ({ page }) => {
  await page.route(SITE, async (route) => {
    const response = await route.fetch();
    const policy = "default-src 'self'; img-src 'self' data:; script-src 'self' 'unsafe-inline'";
    await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': policy } });
  });
  const violations: string[] = [];
  page.on('console', (message) => {
    if (/content.security.policy/i.test(message.text())) violations.push(message.text());
  });
  await visit(page);
  await expect(decor(page).pieces('top')).toHaveCount(1);
  await expect.poll(() => painted(page, [0, 0, 1, 1])).toBeGreaterThan(0);
  expect(violations).toEqual([]);
});

test('NFR-012: the button works with the keyboard and is large enough', async ({ page }) => {
  await visit(page);
  const { button, canvas } = decor(page);
  await expect(canvas).toHaveCount(1);
  const box = (await button.boundingBox())!;
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(canvas).toHaveCount(0);
  await page.keyboard.press('Space');
  await expect(canvas).toHaveCount(1);
});

test('the decoration is left out when the page is printed', async ({ page }) => {
  await visit(page);
  await expect(decor(page).canvas).toHaveCount(1);
  await page.emulateMedia({ media: 'print' });
  await expect(decor(page).host).toHaveCSS('display', 'none');
});
