import { FrameGovernor } from './governor.js';
import { centerFade, createSprite, createStar, moveStar, type Star } from './stars.js';

const OPACITY = 0.6;
const MAX_PIXEL_RATIO = 2;

export function defaultCount(width: number, height: number): number {
  return Math.round(Math.min(80, Math.max(24, (width * height) / 12_000)));
}

/** Mid-Autumn star layer. Throwaway probe code: M2 rewrites it. */
export class StarEffect {
  private readonly canvas = document.createElement('canvas');
  private readonly context = this.canvas.getContext('2d')!;
  private readonly sprite = createSprite(64);
  private readonly governor: FrameGovernor | null;
  private stars: Star[] = [];
  private width = 0;
  private height = 0;
  private frame = 0;
  private last: number | null = null;

  constructor(count: number, adaptive: boolean) {
    this.canvas.id = 'layer';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.governor = adaptive ? new FrameGovernor(count) : null;
    this.resize();
    this.stars = Array.from({ length: count }, () => createStar(this.width, this.height));
  }

  get count(): number {
    return this.stars.length;
  }

  start(): void {
    document.body.append(this.canvas);
    addEventListener('resize', this.resize);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.onVisibility();
  }

  stop(): void {
    cancelAnimationFrame(this.frame);
    removeEventListener('resize', this.resize);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.canvas.remove();
  }

  private readonly resize = () => {
    const ratio = Math.min(devicePixelRatio, MAX_PIXEL_RATIO);
    // Keep stars in place relative to the screen when the mobile address bar shows or hides.
    // A page that starts hidden can report a size of 0, which leaves nothing to scale from.
    if (this.width > 0 && this.height > 0) {
      for (const star of this.stars) {
        star.x *= innerWidth / this.width;
        star.y *= innerHeight / this.height;
      }
    } else {
      this.stars = this.stars.map(() => createStar(innerWidth, innerHeight));
    }
    this.width = innerWidth;
    this.height = innerHeight;
    this.canvas.width = this.width * ratio;
    this.canvas.height = this.height * ratio;
    this.context.scale(ratio, ratio);
  };

  private readonly onVisibility = () => {
    cancelAnimationFrame(this.frame);
    this.last = null;
    this.governor?.reset();
    if (!document.hidden) this.frame = requestAnimationFrame(this.draw);
  };

  private readonly draw = (now: number) => {
    if (this.last !== null) {
      const elapsed = now - this.last;
      if (this.governor) this.stars.length = this.governor.record(elapsed);
      // Cap the step so stars do not jump after a long frame.
      const seconds = Math.min(elapsed, 100) / 1000;
      for (const star of this.stars) moveStar(star, seconds, this.width, this.height);
    }
    this.last = now;
    this.context.clearRect(0, 0, this.width, this.height);
    for (const star of this.stars) {
      this.context.globalAlpha = OPACITY * centerFade(star.x, this.width) * (0.75 + 0.25 * Math.sin(star.phase));
      this.context.drawImage(this.sprite, star.x - star.size / 2, star.y - star.size / 2, star.size, star.size);
    }
    this.frame = requestAnimationFrame(this.draw);
  };
}
