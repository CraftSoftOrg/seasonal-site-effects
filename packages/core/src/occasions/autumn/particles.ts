import type { ParticleArt } from '../types.js';
import amber from './maple-amber.svg?raw';
import crimson from './maple-crimson.svg?raw';
import orange from './maple-orange.svg?raw';

export default {
  sprites: [amber, crimson, orange],
  size: [14, 28],
  fall: [28, 66],
  sway: [24, 64],
  spin: 0.6,
  flip: true,
  twinkle: 0,
} satisfies ParticleArt;
