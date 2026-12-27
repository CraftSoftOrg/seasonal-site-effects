import type { FramePiece } from '../types.js';
import flakeString from './flake-string.svg?raw';
import icicles from './icicles.svg?raw';
import snowyForest from './snowy-forest.svg?raw';

export default [
  { side: 'top', svg: icicles, width: 400, height: 86, align: 'repeat' },
  { side: 'left', svg: flakeString, width: 64, height: 360, align: 'repeat' },
  { side: 'right', svg: flakeString, width: 64, height: 360, align: 'repeat' },
  { side: 'bottom', svg: snowyForest, width: 480, height: 84, align: 'repeat' },
] satisfies FramePiece[];
