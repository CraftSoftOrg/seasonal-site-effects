import type { ParticleArt } from '../types.js';
import blossom from './cherry-blossom.svg?raw';
import petal from './cherry-petal.svg?raw';

export default {
  sprites: [petal, petal, petal, blossom],
  size: [10, 20],
  fall: [18, 44],
  sway: [20, 56],
  spin: 0.7,
  flip: true,
  twinkle: 0,
} satisfies ParticleArt;
