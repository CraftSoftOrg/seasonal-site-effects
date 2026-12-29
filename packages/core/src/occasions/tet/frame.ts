import type { FramePiece } from '../types.js';
import apricot from './apricot-branch.svg?raw';
import apricotSide from './apricot-side.svg?raw';
import ground from './fallen-petals.svg?raw';
import peach from './peach-branch.svg?raw';
import peachSide from './peach-side.svg?raw';

export default [
  { side: 'top', svg: apricot, width: 300, height: 134, align: 'start' },
  { side: 'top', svg: peach, width: 300, height: 134, align: 'end' },
  { side: 'left', svg: apricotSide, width: 110, height: 420, align: 'end' },
  { side: 'right', svg: peachSide, width: 110, height: 420, align: 'end' },
  { side: 'bottom', svg: ground, width: 420, height: 46, align: 'repeat' },
] satisfies FramePiece[];
