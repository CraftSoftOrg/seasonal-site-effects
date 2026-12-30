import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BLOOM_STEPS, bloomPicture, readShare } from '../src/bloom.js';

const ROOT = join(import.meta.dirname, '../src/occasions');
const pictures = readdirSync(ROOT, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.svg'))
  .map((file) => [file, readFileSync(join(ROOT, file), 'utf8')] as const);
const opening = pictures.filter(([, svg]) => svg.includes('<!--o-->'));
const steps = Array.from({ length: BLOOM_STEPS + 1 }, (_, step) => step);

describe('bloomPicture', () => {
  it('has something that opens in every occasion', () => {
    const folders = readdirSync(ROOT, { withFileTypes: true }).filter((entry) => entry.isDirectory());
    expect(new Set(opening.map(([file]) => file.split('/')[0]))).toEqual(new Set(folders.map(({ name }) => name)));
  });
  it.each(opening)('%s opens step by step', (_file, svg) => {
    const lengths = steps.map((step) => bloomPicture(svg, step).length);
    expect(lengths).toEqual([...lengths].sort((a, b) => a - b));
    expect(lengths[0]).toBeLessThan(svg.length);
    expect(bloomPicture(svg, BLOOM_STEPS)).toBe(svg);
  });
  it.each(opening)('%s stays a whole picture at every step', (_file, svg) => {
    for (const step of steps) {
      const picture = bloomPicture(svg, step);
      const open: string[] = [];
      for (const [, close, name, self] of picture.matchAll(/<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g)) {
        if (close) expect(open.pop()).toBe(name);
        else if (!self) open.push(name!);
      }
      expect(open).toEqual([]);
    }
  });
  it('starts with something open, spread over the picture', () => {
    const row = Array.from({ length: 60 }, (_, i) => `<!--o--><i${i}/><!--/o-->`).join('');
    const first = [...bloomPicture(row, 0).matchAll(/<i(\d+)/g)].map(([, i]) => Number(i));
    expect(first.length).toBeGreaterThan(4);
    for (const third of [0, 20, 40]) expect(first.some((i) => i >= third && i < third + 20)).toBe(true);
  });
});

describe('readShare', () => {
  it('goes from the top to the end of the page', () => {
    expect([0, 500, 1000].map((y) => readShare(y, 1800, 800))).toEqual([0, 0.5, 1]);
  });
  it('stays inside when the page bounces', () => {
    expect([-50, 1100].map((y) => readShare(y, 1800, 800))).toEqual([0, 1]);
  });
  it('has no answer for a page that does not scroll', () => {
    expect(readShare(0, 800, 800)).toBeNull();
  });
});
