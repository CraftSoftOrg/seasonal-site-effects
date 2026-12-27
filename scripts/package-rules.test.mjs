import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { SIZE_LIMIT, findOversized, findRuntimeDependencies } from './package-rules.mjs';

describe('package rules', () => {
  it('accepts code whose compressed size is within the limit', () => {
    expect(findOversized({ 'a.js': 'a'.repeat(SIZE_LIMIT * 10) })).toEqual([]);
  });

  it('reports code whose compressed size is over the limit', () => {
    const [found] = findOversized({ 'a.js': randomBytes(SIZE_LIMIT + 1) });
    expect(found.name).toBe('a.js');
    expect(found.size).toBeGreaterThan(SIZE_LIMIT);
  });

  it('allows development dependencies only', () => {
    expect(findRuntimeDependencies({ devDependencies: { vite: '1' } })).toEqual([]);
    expect(findRuntimeDependencies({ dependencies: { a: '1' }, peerDependencies: { b: '1' } })).toEqual(['a', 'b']);
  });
});
