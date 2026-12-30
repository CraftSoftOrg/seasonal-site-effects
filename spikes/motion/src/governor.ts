export const TARGET_FPS = 30;
// Screens locked to 30 Hz report 29.9 to 30.1, which must not count as slow.
const TOLERANCE_FPS = 0.5;
const WINDOW_MS = 1000;
const REDUCTION = 0.7;
export const MIN_PARTICLES = 6;

/** Lowers the particle count while the device stays below the target frame rate. It never raises it again. */
export class FrameGovernor {
  private elapsed = 0;
  private frames = 0;

  constructor(public count: number) {}

  /** Feed one frame duration in ms; returns the particle count to use. */
  record(frameMs: number): number {
    this.elapsed += frameMs;
    this.frames += 1;
    if (this.elapsed >= WINDOW_MS) {
      const fps = (this.frames * 1000) / this.elapsed;
      if (fps < TARGET_FPS - TOLERANCE_FPS) {
        this.count = Math.min(this.count, Math.max(MIN_PARTICLES, Math.floor(this.count * REDUCTION)));
      }
      this.reset();
    }
    return this.count;
  }

  /** Drop the current window, e.g. after the tab was hidden. */
  reset(): void {
    this.elapsed = 0;
    this.frames = 0;
  }
}
