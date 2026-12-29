const TARGET_FPS = 30;
// Screens locked to 30 Hz report 29.9 to 30.1, which must not count as slow.
const TOLERANCE_FPS = 0.5;
const WINDOW_MS = 1000;
const REDUCTION = 0.7;
const MIN_SCALE = 0.1;

/** Lowers the share of particles while the device stays below the target frame rate. It never raises it again. */
export class FrameGovernor {
  scale = 1;
  private elapsed = 0;
  private frames = 0;
  // The first window after a (re)start is full of page work that says nothing about the effect.
  private warmingUp = true;
  private wasSlow = false;

  /** Feed one frame duration in ms. */
  record(frameMs: number): void {
    this.elapsed += frameMs;
    this.frames += 1;
    if (this.elapsed < WINDOW_MS) return;
    const fps = (this.frames * 1000) / this.elapsed;
    const isSlow = !this.warmingUp && fps < TARGET_FPS - TOLERANCE_FPS;
    // One slow window can be a single long task of the website; two in a row are the device.
    if (isSlow && this.wasSlow) this.scale = Math.max(MIN_SCALE, this.scale * REDUCTION);
    this.wasSlow = isSlow;
    this.warmingUp = false;
    this.elapsed = 0;
    this.frames = 0;
  }

  /** Drop the current window, e.g. after the tab was hidden. */
  reset(): void {
    this.elapsed = 0;
    this.frames = 0;
    this.wasSlow = false;
    this.warmingUp = true;
  }
}
