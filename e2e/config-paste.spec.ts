import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { expect, test } from '@playwright/test';

const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
let root: string;
let server: Server;
let base: string;

test.beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), 'config-paste-'));
  cpSync('spikes/config-paste', root, { recursive: true });
  server = createServer((request, response) => {
    const path = new URL(request.url ?? '/', 'http://localhost').pathname;
    const file = join(root, path === '/' ? 'index.html' : path);
    try {
      const body = readFileSync(file);
      // A long lifetime on purpose: the probe has to get the new file anyway.
      response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'text/plain', 'cache-control': 'max-age=3600' });
      response.end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
});

test.afterEach(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  rmSync(root, { recursive: true });
});

test('shows a pasted value after a reload, even when the host allows caching', async ({ page }) => {
  await page.goto(base);
  await expect(page.locator('#opacity')).toHaveText('60');
  writeFileSync(join(root, 'decor.config.json'), '{"version":1,"style":{"opacity":25}}');
  await page.reload();
  await expect(page.locator('#opacity')).toHaveText('25');
});

test('reads the file from another path', async ({ page }) => {
  mkdirSync(join(root, 'settings'));
  writeFileSync(join(root, 'settings/custom.json'), '{"style":{"opacity":10}}');
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  writeFileSync(join(root, 'index.html'), html.replace('data-config="decor.config.json"', 'data-config="settings/custom.json"'));
  await page.goto(base);
  await expect(page.locator('#opacity')).toHaveText('10');
});

for (const [name, content, reason] of [
  ['missing', null, '404'],
  ['not JSON', 'oops', 'Reason'],
  ['without a usable value', '{"style":{"opacity":"high"}}', 'not a number'],
] as const) {
  test(`falls back to the default when the file is ${name}`, async ({ page }) => {
    const file = join(root, 'decor.config.json');
    if (content === null) rmSync(file);
    else writeFileSync(file, content);
    await page.goto(base);
    await expect(page.locator('#message')).toContainText(reason);
    await expect(page.locator('#opacity')).toHaveText('60');
    await expect(page.locator('h1')).toBeVisible();
  });
}
