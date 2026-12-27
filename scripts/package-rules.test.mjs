import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { ART_LIMIT, SIZE_LIMIT, findRuntimeDependencies, groupSizes, findReleaseProblems } from './package-rules.mjs';

describe('package rules', () => {
  it('adds up all code files', () => {
    const half = Math.ceil(SIZE_LIMIT / 2) + 1;
    const [code] = groupSizes({ 'a.js': randomBytes(half), 'nested/b.js': randomBytes(half) });
    expect(code.name).toBe('code');
    expect(code.size).toBeGreaterThan(code.limit);
  });

  it('measures the pictures of each occasion on their own', () => {
    const groups = groupSizes({
      'core.js': 'a',
      'art/mid-autumn-frame.js': randomBytes(ART_LIMIT),
      'art/mid-autumn-particles.js': 'a',
      'art/tet-frame.js': 'a',
    });
    const over = groups.filter(({ size, limit }) => size > limit).map(({ name }) => name);
    expect(groups).toHaveLength(3);
    expect(over).toEqual(['pictures of mid-autumn']);
  });

  it('allows development dependencies only', () => {
    expect(findRuntimeDependencies({ devDependencies: { vite: '1' } })).toEqual([]);
    expect(findRuntimeDependencies({ dependencies: { a: '1' }, peerDependencies: { b: '1' } })).toEqual(['a', 'b']);
  });
});

describe('findReleaseProblems', () => {
  const ready = { version: '1.0.0', license: 'MIT', repository: { url: 'git+https://example.com/a.git' } };
  it('accepts a public package with a licence and a matching tag', () => {
    expect(findReleaseProblems(ready, 'v1.0.0')).toEqual([]);
  });
  it('refuses a private package, a missing licence and another version', () => {
    expect(findReleaseProblems({ version: '1.0.0', private: true, license: 'UNLICENSED' }, 'v1.0.1')).toHaveLength(4);
  });
});
