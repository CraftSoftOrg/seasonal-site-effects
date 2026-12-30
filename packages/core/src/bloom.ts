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

/** Pages often become longer, or scroll back to the top, a moment after they open. */
const SETTLE_MS = 1000;

/** Follows how much of the page was read. The step only goes back when the address changes without a reload. */
export class ReadingProgress {
  step = 0;
  private address = location.pathname;
  private frame = 0;
  private settling = 0;
  private readonly growth = new ResizeObserver(() => this.schedule());

  constructor(private readonly onStep: () => void) {
    if (!this.follow()) this.settle();
    addEventListener('scroll', this.schedule, { passive: true });
    addEventListener('resize', this.schedule);
    this.growth.observe(document.documentElement);
    this.growth.observe(document.body);
  }

  stop(): void {
    cancelAnimationFrame(this.frame);
    clearTimeout(this.settling);
    removeEventListener('scroll', this.schedule);
    removeEventListener('resize', this.schedule);
    this.growth.disconnect();
  }

  private readonly schedule = (): void => {
    this.frame ||= requestAnimationFrame(() => {
      this.frame = 0;
      if (location.pathname !== this.address) {
        this.address = location.pathname;
        this.settle(true);
      } else if (!this.settling) this.notify(() => this.follow());
    });
  };

  /** Waits for the page to take its shape. One that still does not scroll has nothing to wait for, so it opens. */
  private settle(restart = false): void {
    clearTimeout(this.settling);
    this.settling = window.setTimeout(() => {
      this.settling = 0;
      this.notify(() => {
        if (restart) this.step = 0;
        if (!this.follow()) this.step = BLOOM_STEPS;
      });
    }, SETTLE_MS);
  }

  /** False when the page does not scroll. Later that only means a menu or a dialog is holding it still. */
  private follow(): boolean {
    const share = readShare(scrollY, document.documentElement.scrollHeight, innerHeight);
    if (share !== null) this.step = Math.max(this.step, Math.round(share * BLOOM_STEPS));
    return share !== null;
  }

  private notify(measure: () => void): void {
    const before = this.step;
    measure();
    if (this.step !== before) this.onStep();
  }
}
