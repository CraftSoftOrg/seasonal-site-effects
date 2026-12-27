import { describe, expect, it } from 'vitest';
import { findOccasion, nextPeriod } from '../src/calendar.js';
import { defaultConfig, readConfig } from '../src/config.js';
import { OCCASIONS, type Occasion } from '../src/occasions/index.js';

const config = defaultConfig();
const on = (date: string) => new Date(`${date}T12:00:00`);
const idOn = (date: string, input: object = {}) => findOccasion(readConfig({ version: 1, ...input }).config, on(date))?.id ?? null;

describe('findOccasion', () => {
  it('is right on every day of 2027', () => {
    // Written by hand from the calendar, not computed: [first day, last day, occasion].
    const expected: [string, string, string][] = [
      ['2027-01-23', '2027-02-12', 'tet'],
      ['2027-09-05', '2027-09-15', 'midAutumn'],
      ['2027-12-01', '2027-12-26', 'christmas'],
    ];
    const wrong: string[] = [];
    let days = 0;
    for (const day = on('2027-01-01'); day.getFullYear() === 2027; day.setDate(day.getDate() + 1)) {
      const text = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
      const want = expected.find(([first, last]) => text >= first && text <= last)?.[2] ?? null;
      if ((findOccasion(config, day)?.id ?? null) !== want) wrong.push(text);
      days += 1;
    }
    expect(days).toBe(365);
    expect(wrong).toEqual([]);
  });

  it('uses the date of the device at the first and last minute', () => {
    expect(findOccasion(config, new Date('2027-12-01T00:00:00'))?.id).toBe('christmas');
    expect(findOccasion(config, new Date('2027-12-26T23:59:59'))?.id).toBe('christmas');
    expect(findOccasion(config, new Date('2027-12-27T00:00:00'))).toBeNull();
  });

  it('follows a period across New Year', () => {
    const long = { occasions: { christmas: { daysAfter: 20 }, tet: { enabled: false } } };
    expect(idOn('2027-12-31', long)).toBe('christmas');
    expect(idOn('2028-01-14', long)).toBe('christmas');
    expect(idOn('2028-01-15', long)).toBeNull();
    // Tet 2028 is on 26 January, so 45 days before starts in 2027.
    expect(idOn('2027-12-30', { occasions: { tet: { daysBefore: 45 } } })).toBe('tet');
  });

  it('respects disabled occasions and changed days', () => {
    expect(idOn('2027-12-20', { occasions: { christmas: { enabled: false } } })).toBeNull();
    expect(idOn('2027-12-20', { occasions: { christmas: { daysBefore: 2 } } })).toBeNull();
  });

  it('prefers the occasion that starts later when two overlap', () => {
    const overlap = { occasions: { christmas: { daysAfter: 45 }, tet: { daysBefore: 20 } } };
    expect(idOn('2028-01-05', overlap)).toBe('christmas');
    expect(idOn('2028-01-06', overlap)).toBe('tet');
  });

  it('skips lunar occasions outside the table and says so', () => {
    const messages: string[] = [];
    expect(findOccasion(config, on('2050-01-25'), OCCASIONS, (message) => messages.push(message))).toBeNull();
    expect(messages).toHaveLength(2);
    expect(findOccasion(config, on('2050-12-25'))?.id).toBe('christmas');
  });

  it('shows an added occasion without a change here', () => {
    const extra: Occasion = { ...OCCASIONS[0]!, id: 'harvest', date: (year) => `${year}-05-10`, daysBefore: 1, daysAfter: 1 };
    const occasions = [...OCCASIONS, extra];
    expect(findOccasion(readConfig({ version: 1 }, occasions).config, on('2027-05-11'), occasions)?.id).toBe('harvest');
  });
});

describe('nextPeriod', () => {
  const [tet] = OCCASIONS;
  it('gives the dates of the coming occasion', () => {
    expect(nextPeriod(tet!, config.occasions.tet!, on('2026-12-27'))).toEqual({ year: 2027, start: '2027-01-23', end: '2027-02-12' });
  });
  it('moves on once the period is over', () => {
    expect(nextPeriod(tet!, config.occasions.tet!, on('2027-02-12'))?.year).toBe(2027);
    expect(nextPeriod(tet!, config.occasions.tet!, on('2027-02-13'))?.year).toBe(2028);
  });
  it('is null when the table ends', () => {
    expect(nextPeriod(tet!, config.occasions.tet!, on('2046-06-01'))).toBeNull();
  });
});

describe('the end of the date table', () => {
  const messagesOn = (date: string): string[] => {
    const messages: string[] = [];
    findOccasion(defaultConfig(), new Date(`${date}T12:00:00`), undefined, (message) => messages.push(message));
    return messages;
  };
  it('asks for an upgrade only once the table has ended', () => {
    expect(messagesOn('2026-12-20')).toEqual([]);
    expect(messagesOn('2046-12-20')).toEqual([]);
    expect(messagesOn('2047-01-20')).toHaveLength(2);
  });
});

describe('seasons', () => {
  const all = { occasions: Object.fromEntries(['spring', 'summer', 'autumn', 'winter'].map((id) => [id, { enabled: true }])) };

  // Written by hand: [first day, last day, occasion]. Holidays interrupt a season, which then continues.
  const years: Record<number, [string, string, string][]> = {
    2027: [
      ['2027-01-01', '2027-01-22', 'winter'],
      ['2027-01-23', '2027-02-12', 'tet'],
      ['2027-02-13', '2027-02-28', 'winter'],
      ['2027-03-01', '2027-05-31', 'spring'],
      ['2027-06-01', '2027-08-31', 'summer'],
      ['2027-09-01', '2027-09-04', 'autumn'],
      ['2027-09-05', '2027-09-15', 'midAutumn'],
      ['2027-09-16', '2027-11-30', 'autumn'],
      ['2027-12-01', '2027-12-26', 'christmas'],
      ['2027-12-27', '2027-12-31', 'winter'],
    ],
    // A leap year; Tet is on 26 January and Mid-Autumn on 3 October.
    2028: [
      ['2028-01-01', '2028-01-11', 'winter'],
      ['2028-01-12', '2028-02-01', 'tet'],
      ['2028-02-02', '2028-02-29', 'winter'],
      ['2028-03-01', '2028-05-31', 'spring'],
      ['2028-06-01', '2028-08-31', 'summer'],
      ['2028-09-01', '2028-09-22', 'autumn'],
      ['2028-09-23', '2028-10-03', 'midAutumn'],
      ['2028-10-04', '2028-11-30', 'autumn'],
      ['2028-12-01', '2028-12-26', 'christmas'],
      ['2028-12-27', '2028-12-31', 'winter'],
    ],
  };
  it.each([[2027, 365], [2028, 366]])('are right on every day of %i', (year, length) => {
    const wrong: string[] = [];
    let days = 0;
    for (const day = on(`${year}-01-01`); day.getFullYear() === year; day.setDate(day.getDate() + 1)) {
      const text = `${year}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
      const want = years[year]!.find(([first, last]) => text >= first && text <= last)?.[2];
      if (idOn(text, all) !== want) wrong.push(text);
      days += 1;
    }
    expect(days).toBe(length);
    expect(wrong).toEqual([]);
  });

  it('are off until they are turned on', () => {
    expect(OCCASIONS.filter(({ id }) => !config.occasions[id]!.enabled).map(({ id }) => id)).toEqual(['spring', 'summer', 'autumn', 'winter']);
  });

  it('give way to a holiday that started earlier', () => {
    const early = { occasions: { christmas: { daysBefore: 45 }, winter: { enabled: true } } };
    expect(idOn('2027-12-05', early)).toBe('christmas');
  });

  it('never run past their last day', () => {
    const late = { occasions: { winter: { enabled: true, daysAfter: 91 } } };
    expect(idOn('2027-02-28', { occasions: { ...late.occasions, tet: { enabled: false } } })).toBe('winter');
    expect(idOn('2027-03-01', late)).toBeNull();
  });
});
