import type { FramePiece } from '../types.js';
import clouds from './clouds.svg?raw';
import side from './lantern-string.svg?raw';
import top from './lanterns.svg?raw';

export default [
  { side: 'top', svg: top, width: 440, height: 130, align: 'repeat' },
  { side: 'left', svg: side, width: 80, height: 360, align: 'repeat' },
  { side: 'right', svg: side, width: 80, height: 360, align: 'repeat' },
  { side: 'bottom', svg: clouds, width: 360, height: 64, align: 'repeat' },
] satisfies FramePiece[];
