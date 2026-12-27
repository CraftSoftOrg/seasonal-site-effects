import { StarEffect } from './effect.js';
import { summarize, type FrameStats } from './stats.js';

export type RunName = 'noEffect' | 'effect' | 'adaptiveEffect';

export interface RunResult extends FrameStats {
  run: RunName;
  particlesAtStart: number;
  particlesAtEnd: number;
}

const RUNS: RunName[] = ['noEffect', 'effect', 'adaptiveEffect'];
const SCROLL_PIXELS_PER_SECOND = 400;

/** Three timed runs while scrolling. Rejects when the page is hidden, because browsers then stop drawing. */
export async function measure(seconds: number, count: number, onRun: (index: number) => void): Promise<RunResult[]> {
  const results: RunResult[] = [];
  for (const [index, run] of RUNS.entries()) {
    onRun(index);
    const effect = run === 'noEffect' ? null : new StarEffect(count, run === 'adaptiveEffect');
    effect?.start();
    try {
      const particlesAtStart = effect?.count ?? 0;
      const frameTimes = await scrollFor(seconds);
      results.push({ run, ...summarize(frameTimes), particlesAtStart, particlesAtEnd: effect?.count ?? 0 });
    } finally {
      effect?.stop();
    }
  }
  return results;
}

function scrollFor(seconds: number): Promise<number[]> {
  return new Promise((resolve, reject) => {
    const frameTimes: number[] = [];
    const limit = document.documentElement.scrollHeight - innerHeight;
    let start: number | null = null;
    let last = 0;

    const finish = (settle: () => void) => {
      document.removeEventListener('visibilitychange', onHidden);
      settle();
    };
    const onHidden = () => finish(() => reject(new Error('Page was hidden')));

    const step = (now: number) => {
      if (document.hidden) return;
      if (start === null) start = now;
      else frameTimes.push(now - last);
      last = now;
      const elapsed = now - start;
      // Scroll down, then back up, for as long as the run lasts.
      const distance = ((elapsed / 1000) * SCROLL_PIXELS_PER_SECOND) % (2 * limit);
      scrollTo(0, distance > limit ? 2 * limit - distance : distance);
      if (elapsed >= seconds * 1000) finish(() => resolve(frameTimes));
      else requestAnimationFrame(step);
    };

    document.addEventListener('visibilitychange', onHidden);
    requestAnimationFrame(step);
  });
}
