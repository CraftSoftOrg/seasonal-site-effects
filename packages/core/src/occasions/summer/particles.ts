import type { ParticleArt } from '../types.js';
import flower from './frangipani.svg?raw';
import sunlight from './sunlight.svg?raw';

export default {
  sprites: [sunlight, sunlight, flower],
  size: [12, 26],
  fall: [8, 24],
  sway: [10, 30],
  spin: 0.3,
  flip: false,
  twinkle: 0.3,
} satisfies ParticleArt;
