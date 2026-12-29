import type { ParticleArt } from '../types.js';
import glow from './glow.svg?raw';
import star from './star.svg?raw';

export default {
  sprites: [star, star, glow],
  size: [12, 28],
  fall: [-16, -5],
  sway: [4, 14],
  spin: 0.12,
  flip: false,
  twinkle: 0.75,
} satisfies ParticleArt;
