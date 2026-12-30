// Serves the built demo: the sample website, the package, the npm example and the settings page.
// Usage: node scripts/serve.mjs [--port 4300] [--host]. --host also opens it to the local network.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const MOUNTS = [
  ['/package/', 'packages/core/dist'],
  ['/setting/', 'apps/settings/dist'],
  ['/npm/', 'examples/npm/dist'],
  ['/', 'examples/html'],
].map(([prefix, directory]) => [prefix, join(ROOT, directory)]);
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
};

const args = process.argv.slice(2);
const port = Number(args[args.indexOf('--port') + 1]) || 4300;
const host = args.includes('--host') ? '0.0.0.0' : '127.0.0.1';

createServer(async (request, response) => {
  try {
    const path = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
    const [prefix, directory] = MOUNTS.find(([start]) => path.startsWith(start));
    const file = normalize(join(directory, path.slice(prefix.length), path.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(directory + sep)) throw new Error('outside the site');
    const body = await readFile(file);
    // Like an ordinary host, which lets browsers keep files for an hour.
    const cache = extname(file) === '.html' ? 'no-cache' : 'max-age=3600';
    response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': cache });
    response.end(body);
  } catch {
    response.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');
  }
}).listen(port, host, () => {
  console.log(`Sample website   http://localhost:${port}/?decor-preview=tet`);
  console.log(`Settings page    http://localhost:${port}/setting/`);
});
