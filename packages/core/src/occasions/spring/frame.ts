import type { FramePiece } from '../types.js';
import cherryStrand from './cherry-strand.svg?raw';
import meadow from './meadow.svg?raw';
import weepingCherry from './weeping-cherry.svg?raw';

export default [
  { side: 'top', svg: weepingCherry, width: 420, height: 120, align: 'repeat' },
  { side: 'left', svg: cherryStrand, width: 70, height: 380, align: 'repeat' },
  { side: 'right', svg: cherryStrand, width: 70, height: 380, align: 'repeat' },
  { side: 'bottom', svg: meadow, width: 420, height: 56, align: 'repeat' },
] satisfies FramePiece[];
