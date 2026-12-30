import type { Style } from './config.js';
import { FrameGovernor } from './governor.js';
import type { ParticleArt } from './occasions/index.js';
import { NARROW_WIDTH, particleCount, spreadX, visibility } from './placement.js';

const MAX_PIXEL_RATIO = 2;
const SPRITE_PIXELS = 128;
const SPEED = { slow: 0.6, medium: 1, fast: 1.7 };
const SIZE = { small: 0.7, medium: 1, large: 1.45 };
const TURN = Math.PI * 2;

interface Particle {
  /** Even random number that decides the horizontal position. */
  spread: number;
  /** Share of the height, so a new screen size does not move anything. */
  y: number;
  /** 0 is far away: small and slow. 1 is near. */
  depth: number;
  phase: number;
  rate: number;
  spin: number;
  sprite: HTMLCanvasElement;
}

const between = ([low, high]: [number, number], share: number): number => low + (high - low) * share;

export const svgUrl = (svg: string): string => `data:image/svg+xml,${encodeURIComponent(svg)}`;

function drawSprite(svg: string): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const sprite = document.createElement('canvas');
      sprite.width = sprite.height = SPRITE_PIXELS;
      sprite.getContext('2d')!.drawImage(image, 0, 0, SPRITE_PIXELS, SPRITE_PIXELS);
      resolve(sprite);
    };
    image.onerror = () => reject(new Error('a picture could not be drawn'));
    image.src = svgUrl(svg);
  });
}

/** Draws every sprite once. Broken ones are left out; it only fails when none is left. */
export async function loadSprites(art: ParticleArt): Promise<HTMLCanvasElement[]> {
  const results = await Promise.allSettled(art.sprites.map(drawSprite));
  const sprites = results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []));
  if (sprites.length === 0) throw new Error('no picture could be drawn');
  return sprites;
}

/** Moving particles on a canvas that fills its parent. */
export class ParticleField {
  readonly canvas = document.createElement('canvas');
  private readonly context = this.canvas.getContext('2d')!;
  private readonly governor = new FrameGovernor();
  private particles: Particle[] = [];
  private width = 0;
  private height = 0;
  private ratio = 1;
  private frame = 0;
  private last: number | null = null;
  private running = false;

  constructor(
    private readonly art: ParticleArt,
    private readonly sprites: HTMLCanvasElement[],
    private style: Style,
  ) {}

  setStyle(style: Style): void {
    this.style = style;
    this.fill();
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    addEventListener('resize', this.resize);
    document.addEventListener('visibilitychange', this.resume);
    this.resize();
    this.resume();
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.frame);
    removeEventListener('resize', this.resize);
    document.removeEventListener('visibilitychange', this.resume);
  }

  private fill(): void {
    const wanted = Math.max(1, Math.round(particleCount(this.width, this.height, this.style.density) * this.governor.scale));
    while (this.particles.length < wanted) this.particles.push(this.create(Math.random()));
    if (this.particles.length > wanted) this.particles.length = wanted;
    this.canvas.dataset.particles = String(wanted);
  }

  private create(y: number): Particle {
    return {
      spread: Math.random(),
      y,
      depth: Math.random(),
      phase: Math.random(),
      rate: 0.6 + Math.random() * 0.4,
      spin: (Math.random() * 2 - 1) * this.art.spin,
      sprite: this.sprites[Math.floor(Math.random() * this.sprites.length)]!,
    };
  }

  private readonly resize = () => {
    this.width = innerWidth;
    this.height = innerHeight;
    this.ratio = Math.min(devicePixelRatio, MAX_PIXEL_RATIO);
    this.canvas.width = Math.round(this.width * this.ratio);
    this.canvas.height = Math.round(this.height * this.ratio);
    this.fill();
    // Changing the size clears the canvas; draw now so it does not flash.
    this.draw(0);
  };

  private readonly resume = () => {
    cancelAnimationFrame(this.frame);
    this.last = null;
    this.governor.reset();
    if (!document.hidden && this.running) this.frame = requestAnimationFrame(this.step);
  };

  private readonly step = (now: number) => {
    if (this.last !== null) {
      const elapsed = now - this.last;
      const { scale } = this.governor;
      this.governor.record(elapsed);
      if (this.governor.scale !== scale) this.fill();
      // Cap the step so nothing jumps after a long frame.
      this.draw(Math.min(elapsed, 100) / 1000);
    }
    this.last = now;
    this.frame = requestAnimationFrame(this.step);
  };

  private draw(seconds: number): void {
    const { art, context, height, ratio, style, width } = this;
    if (width === 0 || height === 0) return;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const pace = SPEED[style.speed] * seconds;
    const margin = (art.size[1] * SIZE.large) / height;

    for (const [index, particle] of this.particles.entries()) {
      particle.y += (between(art.fall, particle.depth) * pace) / height;
      // At most 1 cycle per second at the fastest speed, far below what counts as flashing.
      particle.phase += particle.rate * 0.5 * pace;
      if (particle.y > 1 + margin) this.particles[index] = this.create(-margin);
      else if (particle.y < -margin) this.particles[index] = this.create(1 + margin);

      const wave = Math.sin(particle.phase * TURN);
      const x = spreadX(particle.spread, style.area, style.edgeWidth) + (wave * between(art.sway, particle.depth)) / width;
      const shown = visibility(x, particle.y, style.area, style.edgeWidth, width < NARROW_WIDTH);
      const alpha = shown * (1 - art.twinkle * (0.5 + 0.5 * wave));
      if (alpha <= 0.01) continue;

      const size = between(art.size, particle.depth) * SIZE[style.size];
      const angle = particle.phase * particle.spin * TURN;
      const turned = art.flip ? 0.25 + 0.75 * Math.abs(Math.cos(particle.phase * TURN * 0.7)) : 1;
      const cos = Math.cos(angle) * ratio;
      const sin = Math.sin(angle) * ratio;
      context.setTransform(cos * turned, sin * turned, -sin, cos, x * width * ratio, particle.y * height * ratio);
      if (shown < 1) {
        // Replace what is already there instead of adding to it, so overlapping pieces never hide text more than one.
        context.globalCompositeOperation = 'destination-out';
        context.globalAlpha = 1;
        context.drawImage(particle.sprite, -size / 2, -size / 2, size, size);
        context.globalCompositeOperation = 'source-over';
      }
      context.globalAlpha = alpha;
      context.drawImage(particle.sprite, -size / 2, -size / 2, size, size);
    }
  }
}
