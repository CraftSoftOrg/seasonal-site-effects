import type { FramePiece } from '../types.js';
import boughLeft from './bough-left.svg?raw';
import boughRight from './bough-right.svg?raw';
import cabin from './cabin.svg?raw';
import firsLeft from './firs-left.svg?raw';
import firsRight from './firs-right.svg?raw';
import snowyForest from './snowy-forest.svg?raw';

export default [
  { side: 'left', svg: firsLeft, width: 140, height: 370, align: 'end' },
  { side: 'right', svg: firsRight, width: 140, height: 370, align: 'end' },
  { side: 'top', svg: boughLeft, width: 440, height: 170, align: 'start' },
  { side: 'top', svg: boughRight, width: 330, height: 140, align: 'end' },
  { side: 'bottom', svg: snowyForest, width: 760, height: 100, align: 'repeat' },
  { side: 'bottom', svg: cabin, width: 330, height: 118, align: 'start' },
] satisfies FramePiece[];
