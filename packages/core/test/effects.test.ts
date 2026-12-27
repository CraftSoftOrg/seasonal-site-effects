import { describe, expect, it } from 'vitest';
import { FrameGovernor } from '../src/governor.js';
import { particleCount, spreadX, visibility } from '../src/placement.js';

const samples = Array.from({ length: 10_000 }, (_, i) => (i + 0.5) / 10_000);
const middle = (x: number) => x > 0.2 && x < 0.8;
const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

describe('placement on the whole screen', () => {
  const positions = samples.map((random) => spreadX(random, 'full', 15));

  it('makes the middle 60% at most half as dense as the sides', () => {
    const inside = positions.filter(middle).length / 0.6;
    const outside = positions.filter((x) => !middle(x)).length / 0.4;
    expect(inside / outside).toBeLessThanOrEqual(0.5);
  });

  it.each([['computer', false], ['phone', true]])('makes the middle 60%% at most half as clear as the sides on a %s', (_name, narrow) => {
    const clear = (test: (x: number) => boolean) => average(samples.filter(test).map((x) => visibility(x, 0.5, 'full', 15, narrow)));
    expect(clear(middle) / clear((x) => !middle(x))).toBeLessThanOrEqual(0.5);
  });

  it('stays on the screen', () => {
    expect(Math.min(...positions)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...positions)).toBeLessThanOrEqual(1);
  });
});

describe('placement on the edges', () => {
  it('draws nothing inside the strip', () => {
    for (const x of [0.16, 0.5, 0.84]) for (const y of [0.16, 0.5, 0.84]) expect(visibility(x, y, 'edge', 15, false)).toBe(0);
  });
  it('draws on all four sides', () => {
    for (const [x, y] of [[0.02, 0.5], [0.98, 0.5], [0.5, 0.02], [0.5, 0.98]] as const) expect(visibility(x, y, 'edge', 15, false)).toBe(1);
  });
});

describe('particleCount', () => {
  it('grows with the density and shrinks on phones', () => {
    const count = (density: 'low' | 'medium' | 'high') => particleCount(1280, 720, density);
    expect(count('low')).toBeLessThan(count('medium'));
    expect(count('medium')).toBeLessThan(count('high'));
    expect(particleCount(360, 740, 'low')).toBeLessThan(count('low'));
  });
  it('has an upper limit', () => {
    expect(particleCount(7680, 4320, 'high')).toBe(160);
  });
});

describe('FrameGovernor', () => {
  const run = (governor: FrameGovernor, fps: number, seconds: number) => {
    for (let i = 0; i < fps * seconds; i += 1) governor.record(1000 / fps);
  };
  it('keeps everything at 30 frames per second or more', () => {
    const governor = new FrameGovernor();
    run(governor, 30, 6);
    expect(governor.scale).toBe(1);
  });
  it('lowers the share on a slow device, down to a floor', () => {
    const governor = new FrameGovernor();
    run(governor, 15, 4);
    expect(governor.scale).toBeLessThan(1);
    run(governor, 15, 60);
    expect(governor.scale).toBe(0.1);
  });
  it('ignores one long pause of the website', () => {
    const governor = new FrameGovernor();
    run(governor, 60, 3);
    governor.record(2000);
    run(governor, 60, 3);
    expect(governor.scale).toBe(1);
  });
  it('ignores the busy first second', () => {
    const governor = new FrameGovernor();
    run(governor, 10, 1);
    run(governor, 60, 5);
    expect(governor.scale).toBe(1);
  });
});
