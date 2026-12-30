import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { findRuntimeDependencies, groupSizes } from './package-rules.mjs';

const root = process.argv[2];
if (!root) throw new Error('Usage: node scripts/check-package.mjs <package directory>');

const dist = join(root, 'dist');
const files = Object.fromEntries(
  readdirSync(dist, { recursive: true })
    .map((name) => name.replaceAll('\\', '/'))
    .filter((name) => name.endsWith('.js'))
    .map((name) => [name, readFileSync(join(dist, name))]),
);
if (Object.keys(files).length === 0) throw new Error(`No built scripts in ${dist}`);

const groups = groupSizes(files);
for (const { name, size, limit } of groups) console.log(`${name}: ${size} bytes compressed (limit ${limit})`);

const errors = [
  ...groups
    .filter(({ size, limit }) => size > limit)
    .map(({ name, size, limit }) => `${name} is ${size} bytes compressed, limit is ${limit}`),
  ...findRuntimeDependencies(JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))).map(
    (name) => `Runtime dependency is not allowed: ${name}`,
  ),
];
for (const error of errors) console.error(`ERROR ${error}`);
process.exitCode = errors.length ? 1 : 0;
