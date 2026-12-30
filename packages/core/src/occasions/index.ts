import { getHolidayDate } from '../holiday-dates.js';
import type { Occasion } from './types.js';

export type { FramePiece, Occasion, ParticleArt, Side } from './types.js';

const isoDate = (year: number, month: number, day: number): string => new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);

/** A meteorological season of the northern hemisphere: three months from the first of `month` (0 is January). */
const season = (month: number, daysAfter: number) => ({
  kind: 'season' as const,
  date: (year: number) => isoDate(year, month, 1),
  // Day 0 of the month after the season.
  lastDate: (year: number) => isoDate(year, month + 3, 0),
  daysBefore: 0,
  daysAfter,
});

/** To add an occasion, add its folder and an entry here. Nothing else in the package names an occasion. */
export const OCCASIONS: readonly Occasion[] = [
  {
    id: 'tet',
    color: '#b3202a',
    kind: 'holiday',
    date: (year) => getHolidayDate('tet', year),
    daysBefore: 14,
    daysAfter: 6,
    loadParticles: () => import('./tet/particles.js'),
    loadFrame: () => import('./tet/frame.js'),
  },
  {
    id: 'midAutumn',
    color: '#8f4a0b',
    kind: 'holiday',
    date: (year) => getHolidayDate('midAutumn', year),
    daysBefore: 10,
    daysAfter: 0,
    loadParticles: () => import('./mid-autumn/particles.js'),
    loadFrame: () => import('./mid-autumn/frame.js'),
  },
  {
    id: 'christmas',
    color: '#1f5c3a',
    kind: 'holiday',
    date: (year) => `${year}-12-25`,
    daysBefore: 24,
    daysAfter: 1,
    loadParticles: () => import('./christmas/particles.js'),
    loadFrame: () => import('./christmas/frame.js'),
  },
  {
    id: 'spring',
    color: '#a03a5f',
    ...season(2, 91),
    loadParticles: () => import('./spring/particles.js'),
    loadFrame: () => import('./spring/frame.js'),
  },
  {
    id: 'summer',
    color: '#0f6480',
    ...season(5, 91),
    loadParticles: () => import('./summer/particles.js'),
    loadFrame: () => import('./summer/frame.js'),
  },
  {
    id: 'autumn',
    color: '#9a3f14',
    ...season(8, 90),
    loadParticles: () => import('./autumn/particles.js'),
    loadFrame: () => import('./autumn/frame.js'),
  },
  {
    id: 'winter',
    color: '#2f5a80',
    ...season(11, 90),
    loadParticles: () => import('./winter/particles.js'),
    loadFrame: () => import('./winter/frame.js'),
  },
];
