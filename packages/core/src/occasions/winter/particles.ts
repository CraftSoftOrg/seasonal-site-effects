import type { ParticleArt } from '../types.js';
import crystal from './crystal.svg?raw';
import flake from './flake.svg?raw';
import snow from './snow.svg?raw';

export default {
  sprites: [snow, snow, crystal, flake],
  size: [8, 26],
  fall: [20, 52],
  sway: [8, 30],
  spin: 0.25,
  flip: false,
  twinkle: 0,
} satisfies ParticleArt;
