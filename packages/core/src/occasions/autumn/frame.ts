import type { FramePiece } from '../types.js';
import leafPile from './leaf-pile.svg?raw';
import mapleGarland from './maple-garland.svg?raw';
import mapleStrand from './maple-strand.svg?raw';

export default [
  { side: 'top', svg: mapleGarland, width: 420, height: 96, align: 'repeat' },
  { side: 'left', svg: mapleStrand, width: 70, height: 380, align: 'repeat' },
  { side: 'right', svg: mapleStrand, width: 70, height: 380, align: 'repeat' },
  { side: 'bottom', svg: leafPile, width: 420, height: 56, align: 'repeat' },
] satisfies FramePiece[];
