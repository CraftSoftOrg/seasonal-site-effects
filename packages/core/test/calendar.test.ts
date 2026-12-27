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
