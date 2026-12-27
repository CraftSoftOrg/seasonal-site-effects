import type { FramePiece } from '../types.js';
import side from './garland-side.svg?raw';
import top from './garland.svg?raw';
import snow from './snow-bank.svg?raw';

export default [
  { side: 'top', svg: top, width: 420, height: 104, align: 'repeat' },
  { side: 'left', svg: side, width: 66, height: 380, align: 'repeat' },
  { side: 'right', svg: side, width: 66, height: 380, align: 'repeat' },
  { side: 'bottom', svg: snow, width: 480, height: 70, align: 'repeat' },
] satisfies FramePiece[];
