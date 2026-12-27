import { describe, expect, it } from 'vitest';
import { getHolidayDate } from '../src/holiday-dates.js';

const YEARS = Array.from({ length: 20 }, (_, i) => 2027 + i);

describe('getHolidayDate', () => {
  it('returns the 2027 dates', () => {
    expect(getHolidayDate('tet', 2027)).toBe('2027-02-06');
    expect(getHolidayDate('midAutumn', 2027)).toBe('2027-09-15');
  });

  it('uses the Vietnamese date in years where China differs', () => {
    expect(getHolidayDate('tet', 2030)).toBe('2030-02-02');
    expect(getHolidayDate('midAutumn', 2034)).toBe('2034-09-26');
    expect(getHolidayDate('midAutumn', 2041)).toBe('2041-09-09');
  });

  it('returns null outside the table', () => {
    expect(getHolidayDate('tet', 2026)).toBeNull();
    expect(getHolidayDate('midAutumn', 2050)).toBeNull();
  });

  it.each(YEARS)('has plausible dates for %i', (year) => {
    const tet = getHolidayDate('tet', year)!;
    const midAutumn = getHolidayDate('midAutumn', year)!;
    expect(tet >= `${year}-01-21` && tet <= `${year}-02-21`).toBe(true);
    expect(midAutumn >= `${year}-09-07` && midAutumn <= `${year}-10-08`).toBe(true);
    // 14 days plus seven lunar months (206.7 days), or eight in a year with an early leap month (236.2 days).
    const days = (Date.parse(midAutumn) - Date.parse(tet)) / 86_400_000;
    const nearest = Math.min(Math.abs(days - 220.7), Math.abs(days - 250.2));
    expect(nearest).toBeLessThan(2);
  });
});
