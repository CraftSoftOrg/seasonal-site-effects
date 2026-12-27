import type { FramePiece } from '../types.js';
import palmSideLeft from './palm-side-left.svg?raw';
import palmSideRight from './palm-side-right.svg?raw';
import palmTop from './palm-top.svg?raw';
import sea from './sea.svg?raw';
import sun from './sun.svg?raw';

export default [
  { side: 'top', svg: sun, width: 150, height: 120, align: 'start' },
  { side: 'top', svg: palmTop, width: 300, height: 130, align: 'end' },
  { side: 'left', svg: palmSideLeft, width: 110, height: 340, align: 'end' },
  { side: 'right', svg: palmSideRight, width: 110, height: 340, align: 'end' },
  { side: 'bottom', svg: sea, width: 360, height: 50, align: 'repeat' },
] satisfies FramePiece[];
