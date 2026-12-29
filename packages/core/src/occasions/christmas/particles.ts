import type { ParticleArt } from '../types.js';
import ball from './snowball.svg?raw';
import flake from './snowflake.svg?raw';

export default {
  sprites: [ball, ball, flake],
  size: [6, 20],
  fall: [24, 62],
  sway: [6, 26],
  spin: 0.3,
  flip: false,
  twinkle: 0,
} satisfies ParticleArt;
