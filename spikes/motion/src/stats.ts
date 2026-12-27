export interface FrameStats {
  frames: number;
  averageFps: number;
  /** Share of frames that took longer than 33 ms, from 0 to 1. */
  slowFrameShare: number;
}

export function summarize(frameTimes: readonly number[]): FrameStats {
  const total = frameTimes.reduce((sum, ms) => sum + ms, 0);
  const frames = frameTimes.length;
  return {
    frames,
    averageFps: total ? round((frames * 1000) / total) : 0,
    slowFrameShare: frames ? round(frameTimes.filter((ms) => ms > 33).length / frames) : 0,
  };
}

const SETTLED_MIN_MS = 5000;

/**
 * Average frame rate from `settledFrom` on, the first frame after the particle count last changed.
 * Returns null when less than 5 seconds are left, which is too short to judge.
 */
export function settledFps(frameTimes: readonly number[], settledFrom: number): number | null {
  const settled = frameTimes.slice(settledFrom);
  const total = settled.reduce((sum, ms) => sum + ms, 0);
  return total >= SETTLED_MIN_MS ? summarize(settled).averageFps : null;
}

const round = (value: number) => Math.round(value * 100) / 100;
