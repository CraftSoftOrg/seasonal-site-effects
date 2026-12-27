import { StarEffect } from './effect.js';
import { settledFps, summarize, type FrameStats } from './stats.js';

export type RunName = 'noEffect' | 'effect' | 'adaptiveEffect';

export interface RunResult extends FrameStats {
  run: RunName;
  /** Frame rate after the particle count stopped changing; null when that part of the run is too short. */
  settledFps: number | null;
  particlesAtStart: number;
  particlesAtEnd: number;
}

const RUNS: RunName[] = ['noEffect', 'effect', 'adaptiveEffect'];
const SCROLL_PIXELS_PER_SECOND = 400;

/** Three timed runs while scrolling. Rejects when the page is hidden, because browsers then stop drawing. */
export async function measure(seconds: number, count: number, onRun: (index: number) => void): Promise<RunResult[]> {
  const results: RunResult[] = [];
  // Only granted on localhost or HTTPS; elsewhere the phone's own screen timeout applies.
  const wakeLock = await navigator.wakeLock?.request('screen').catch(() => null);
  try {
    for (const [index, run] of RUNS.entries()) {
      onRun(index);
      const effect = run === 'noEffect' ? null : new StarEffect(count, run === 'adaptiveEffect');
      const particles = () => effect?.count ?? 0;
      effect?.start();
      try {
        const particlesAtStart = particles();
        const { frameTimes, settledFrom } = await scrollFor(seconds, particles);
        results.push({
          run,
          ...summarize(frameTimes),
          settledFps: settledFps(frameTimes, settledFrom),
          particlesAtStart,
          particlesAtEnd: particles(),
        });
      } finally {
        effect?.stop();
      }
    }
    return results;
  } finally {
    await wakeLock?.release();
  }
}

interface ScrollResult {
  frameTimes: number[];
  /** Index of the first frame after the particle count last changed. */
  settledFrom: number;
}

function scrollFor(seconds: number, particles: () => number): Promise<ScrollResult> {
  return new Promise((resolve, reject) => {
    const frameTimes: number[] = [];
    const limit = document.documentElement.scrollHeight - innerHeight;
    let start: number | null = null;
    let last = 0;
    let frame = 0;
    let count = particles();
    let settledFrom = 0;

    const finish = (settle: () => void) => {
      // Browsers keep a pending frame while the page is hidden and run it on return.
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', onHidden);
      settle();
    };
    const onHidden = () => finish(() => reject(new Error('Page was hidden')));

    const step = (now: number) => {
      if (start === null) start = now;
      else frameTimes.push(now - last);
      last = now;
      if (particles() !== count) {
        count = particles();
        settledFrom = frameTimes.length;
      }
      const elapsed = now - start;
      // Scroll down, then back up, for as long as the run lasts.
      const distance = ((elapsed / 1000) * SCROLL_PIXELS_PER_SECOND) % (2 * limit);
      scrollTo(0, distance > limit ? 2 * limit - distance : distance);
      if (elapsed >= seconds * 1000) finish(() => resolve({ frameTimes, settledFrom }));
      else frame = requestAnimationFrame(step);
    };

    // The page may have been hidden between runs, before this listener existed.
    if (document.hidden) return onHidden();
    document.addEventListener('visibilitychange', onHidden);
    frame = requestAnimationFrame(step);
  });
}
