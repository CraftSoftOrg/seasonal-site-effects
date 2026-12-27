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

const round = (value: number) => Math.round(value * 100) / 100;
