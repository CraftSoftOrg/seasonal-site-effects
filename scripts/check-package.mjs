import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { SIZE_LIMIT, findOversized, findRuntimeDependencies } from './package-rules.mjs';

const root = process.argv[2];
if (!root) throw new Error('Usage: node scripts/check-package.mjs <package directory>');

const dist = join(root, 'dist');
const files = Object.fromEntries(
  readdirSync(dist)
    .filter((name) => name.endsWith('.js'))
    .map((name) => [name, readFileSync(join(dist, name))]),
);
if (Object.keys(files).length === 0) throw new Error(`No built scripts in ${dist}`);

for (const [name, content] of Object.entries(files)) {
  console.log(`${name}: ${gzipSync(content).length} bytes compressed (limit ${SIZE_LIMIT})`);
}

const errors = [
  ...findOversized(files).map(({ name, size }) => `${name} is ${size} bytes compressed, limit is ${SIZE_LIMIT}`),
  ...findRuntimeDependencies(JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))).map(
    (name) => `Runtime dependency is not allowed: ${name}`,
  ),
];
for (const error of errors) console.error(`ERROR ${error}`);
process.exitCode = errors.length ? 1 : 0;
