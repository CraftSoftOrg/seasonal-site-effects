import type { FramePiece } from '../types.js';
import beach from './beach.svg?raw';
import boat from './boat.svg?raw';
import sun from './sun.svg?raw';
import tropicalLeft from './tropical-left.svg?raw';
import tropicalRight from './tropical-right.svg?raw';
import tropicalTop from './tropical-top.svg?raw';

export default [
  { side: 'top', svg: sun, width: 210, height: 180, align: 'start' },
  { side: 'top', svg: tropicalTop, width: 400, height: 170, align: 'end' },
  { side: 'bottom', svg: beach, width: 760, height: 84, align: 'repeat' },
  { side: 'bottom', svg: boat, width: 400, height: 84, align: 'start' },
  { side: 'left', svg: tropicalLeft, width: 130, height: 370, align: 'end' },
  { side: 'right', svg: tropicalRight, width: 130, height: 370, align: 'end' },
] satisfies FramePiece[];
