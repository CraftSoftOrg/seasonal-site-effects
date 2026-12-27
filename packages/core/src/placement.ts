import type { Style } from './config.js';

/** Width of each side strip when the whole screen is used; the middle 60% is what people read. */
const SIDE = 0.2;
/** Density and opacity of the middle, compared with the sides. */
export const MIDDLE = 0.38;
const FADE_START = 0.14;

const clamp = (value: number): number => Math.min(1, Math.max(0, value));

/** Maps an even random number to a horizontal position (0 to 1) that is rarer in the middle. */
export function spreadX(random: number, area: Style['area'], edgeWidth: number): number {
  const side = area === 'edge' ? edgeWidth / 100 : SIDE;
  const total = 2 * side + (1 - 2 * side) * MIDDLE;
  const share = side / total;
  if (random < share) return random * total;
  if (random > 1 - share) return 1 - (1 - random) * total;
  return side + ((random - share) / (1 - 2 * share)) * (1 - 2 * side);
}

/** Opacity (0 to 1) of a particle at a position given as shares of the width and height. */
export function visibility(x: number, y: number, area: Style['area'], edgeWidth: number): number {
  const fromSide = Math.min(x, 1 - x);
  if (area === 'edge') {
    const band = edgeWidth / 100;
    const depth = Math.min(fromSide, y, 1 - y) / band;
    // Fades out before the inner border, so nothing is cut in half.
    return clamp((1 - depth) / 0.25);
  }
  return 1 - (1 - MIDDLE) * clamp((fromSide - FADE_START) / (SIDE - FADE_START));
}

const AREA_PER_PARTICLE = 24_000;
const DENSITY = { low: 1, medium: 2, high: 3.5 };
const LIMITS = { min: 8, max: 160 };

/** How many particles suit a screen. Narrow screens get fewer because they are smaller. */
export function particleCount(width: number, height: number, density: Style['density']): number {
  const count = ((width * height) / AREA_PER_PARTICLE) * DENSITY[density];
  return Math.round(Math.min(LIMITS.max, Math.max(LIMITS.min * DENSITY[density], count)));
}
