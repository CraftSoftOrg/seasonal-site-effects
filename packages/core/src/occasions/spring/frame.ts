import type { FramePiece } from '../types.js';
import cherryLeft from './cherry-left.svg?raw';
import cherryRight from './cherry-right.svg?raw';
import flowersLeft from './flowers-left.svg?raw';
import flowersRight from './flowers-right.svg?raw';
import meadow from './meadow.svg?raw';

export default [
  { side: 'left', svg: flowersLeft, width: 120, height: 300, align: 'end' },
  { side: 'right', svg: flowersRight, width: 120, height: 300, align: 'end' },
  { side: 'top', svg: cherryLeft, width: 440, height: 170, align: 'start' },
  { side: 'top', svg: cherryRight, width: 320, height: 140, align: 'end' },
  { side: 'bottom', svg: meadow, width: 760, height: 84, align: 'repeat' },
] satisfies FramePiece[];
