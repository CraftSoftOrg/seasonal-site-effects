import { describe, expect, it } from 'vitest';
import { FrameGovernor, MIN_PARTICLES } from '../src/governor.js';
import { centerFade, createStar, moveStar } from '../src/stars.js';
import { settledFps, summarize } from '../src/stats.js';

const feed = (governor: FrameGovernor, frameMs: number, totalMs: number) => {
  for (let t = 0; t < totalMs; t += frameMs) governor.record(frameMs);
  return governor.count;
};

describe('FrameGovernor', () => {
  it('keeps the count at 30 frames per second or more', () => {
    expect(feed(new FrameGovernor(60), 1000 / 30, 10_000)).toBe(60);
    expect(feed(new FrameGovernor(60), 1000 / 60, 10_000)).toBe(60);
  });

  it('lowers the count below 30 frames per second, down to a floor', () => {
    expect(feed(new FrameGovernor(60), 50, 1000)).toBe(42);
    expect(feed(new FrameGovernor(60), 50, 60_000)).toBe(MIN_PARTICLES);
  });

  it('never raises a count that starts under the floor', () => {
    expect(feed(new FrameGovernor(3), 50, 5000)).toBe(3);
  });

  it('ignores the window that was interrupted by a hidden tab', () => {
    const governor = new FrameGovernor(60);
    feed(governor, 50, 900);
    governor.reset();
    expect(feed(governor, 1000 / 60, 5000)).toBe(60);
  });
});

describe('summarize', () => {
  it('averages over time and counts frames slower than 33 ms', () => {
    expect(summarize([10, 10, 10, 70])).toEqual({ frames: 4, averageFps: 40, slowFrameShare: 0.25 });
  });

  it('handles an empty run', () => {
    expect(summarize([])).toEqual({ frames: 0, averageFps: 0, slowFrameShare: 0 });
  });
});

describe('settledFps', () => {
  const slowStart = Array.from({ length: 60 }, () => 50);
  const steady = Array.from({ length: 300 }, () => 1000 / 30);

  it('ignores the frames before the particle count settled', () => {
    const frameTimes = [...slowStart, ...steady];
    expect(summarize(frameTimes).averageFps).toBeLessThan(30);
    expect(settledFps(frameTimes, slowStart.length)).toBe(30);
  });

  it('uses the whole run when the count never changed', () => {
    expect(settledFps(steady, 0)).toBe(30);
  });

  it('gives no answer when less than 5 seconds are left', () => {
    expect(settledFps(steady, 200)).toBeNull();
  });
});

describe('stars', () => {
  it('stay near the screen', () => {
    const star = createStar(300, 600);
    for (let i = 0; i < 5000; i++) moveStar(star, 0.1, 300, 600);
    expect(star.x).toBeGreaterThanOrEqual(-star.size);
    expect(star.x).toBeLessThanOrEqual(300 + star.size);
    expect(star.y).toBeLessThanOrEqual(600 + star.size);
  });

  it('are fainter in the middle', () => {
    expect(centerFade(150, 300)).toBeLessThan(centerFade(10, 300));
  });
});
