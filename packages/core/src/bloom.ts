/** Steps from the first few flowers to the whole picture. */
export const BLOOM_STEPS = 8;
const FIRST_SHARE = 0.15;
const GOLDEN = 0.618034;
/** `scripts/draw-art.mjs` puts these marks around everything that can open. */
const OPENING = /<!--o-->(.*?)<!--\/o-->/gs;

/** The picture with only the parts that are open at a step. The last step is the picture itself. */
export function bloomPicture(svg: string, step: number): string {
  if (step >= BLOOM_STEPS) return svg;
  const share = FIRST_SHARE + (1 - FIRST_SHARE) * (step / BLOOM_STEPS);
  let index = 0;
  // Multiples of the golden ratio spread evenly, so flowers open all over the branch.
  return svg.replace(OPENING, (_match, part: string) => ((index++ * GOLDEN) % 1 < share ? part : ''));
}

/** How far down the page a scroll position is, from 0 to 1; null when the page does not scroll. */
export function readShare(scrolled: number, pageHeight: number, screenHeight: number): number | null {
  const room = pageHeight - screenHeight;
  return room < 1 ? null : Math.min(1, Math.max(0, scrolled / room));
}

/** Follows how much of the page was read. It never goes back, except when the address changes without a reload. */
export class ReadingProgress {
  step = BLOOM_STEPS;
  private furthest = 0;
  private address = location.pathname;
  private frame = 0;
  // Pages grow while pictures and comments load.
  private readonly growth = new ResizeObserver(() => this.schedule());

  constructor(private readonly onStep: () => void) {
    this.measure();
    addEventListener('scroll', this.schedule, { passive: true });
    addEventListener('resize', this.schedule);
    this.growth.observe(document.documentElement);
    this.growth.observe(document.body);
  }

  stop(): void {
    cancelAnimationFrame(this.frame);
    removeEventListener('scroll', this.schedule);
    removeEventListener('resize', this.schedule);
    this.growth.disconnect();
  }

  private readonly schedule = (): void => {
    this.frame ||= requestAnimationFrame(() => {
      this.frame = 0;
      const before = this.step;
      this.measure();
      if (this.step !== before) this.onStep();
    });
  };

  private measure(): void {
    if (location.pathname !== this.address) {
      this.address = location.pathname;
      this.furthest = 0;
    }
    const share = readShare(scrollY, document.documentElement.scrollHeight, innerHeight);
    // Not remembered: a page that is still loading may be too short to scroll.
    if (share !== null) this.furthest = Math.max(this.furthest, share);
    this.step = share === null ? BLOOM_STEPS : Math.round(this.furthest * BLOOM_STEPS);
  }
}
