import { getHolidayDate } from '../holiday-dates.js';
import type { Occasion } from './types.js';

export type { FramePiece, Occasion, ParticleArt, Side } from './types.js';

/** To add an occasion, add its folder and an entry here. Nothing else in the package names an occasion. */
export const OCCASIONS: readonly Occasion[] = [
  {
    id: 'tet',
    date: (year) => getHolidayDate('tet', year),
    daysBefore: 14,
    daysAfter: 6,
    loadParticles: () => import('./tet/particles.js'),
    loadFrame: () => import('./tet/frame.js'),
  },
  {
    id: 'midAutumn',
    date: (year) => getHolidayDate('midAutumn', year),
    daysBefore: 10,
    daysAfter: 0,
    loadParticles: () => import('./mid-autumn/particles.js'),
    loadFrame: () => import('./mid-autumn/frame.js'),
  },
  {
    id: 'christmas',
    date: (year) => `${year}-12-25`,
    daysBefore: 24,
    daysAfter: 1,
    loadParticles: () => import('./christmas/particles.js'),
    loadFrame: () => import('./christmas/frame.js'),
  },
];
