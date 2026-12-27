import type { ParticleArt } from '../types.js';
import apricot from './apricot-petal.svg?raw';
import apricotBlossom from './apricot-blossom.svg?raw';
import peach from './peach-petal.svg?raw';

export default {
  sprites: [apricot, apricot, peach, peach, apricotBlossom],
  size: [12, 24],
  fall: [26, 58],
  sway: [14, 42],
  spin: 0.9,
  flip: true,
  twinkle: 0,
} satisfies ParticleArt;
