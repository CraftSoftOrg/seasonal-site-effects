import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { findReleaseProblems } from './package-rules.mjs';

const [root, tag] = process.argv.slice(2);
if (!root || !tag) throw new Error('Usage: node scripts/check-release.mjs <package directory> <tag>');

const problems = findReleaseProblems(JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')), tag);
for (const problem of problems) console.error(`ERROR ${problem}`);
process.exitCode = problems.length ? 1 : 0;
