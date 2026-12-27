import { describe, expect, it } from 'vitest';
import { defaultConfig, readConfig, type Notice } from '../src/config.js';
import { nextMainDay } from '../src/calendar.js';
import { noticeContent } from '../src/notice.js';
import { OCCASIONS } from '../src/occasions/index.js';

const notice = (values: Partial<Notice>): Notice => ({ text: 'Hello', until: '', countdown: 'none', position: 'bottom', ...values });
const at = (time: string) => new Date(time).getTime();
const left = (values: Partial<Notice>, mainDay: string | null, time: string) => noticeContent(notice(values), mainDay, at(time))?.left;

describe('noticeContent', () => {
  it('says nothing without a text', () => {
    expect(noticeContent(notice({ text: '' }), null, 0)).toBeNull();
  });
  it('shows through the last day and not a moment longer', () => {
    expect(noticeContent(notice({ until: '2027-12-31' }), null, at('2027-12-31T23:59:59'))).toEqual({ text: 'Hello' });
    expect(noticeContent(notice({ until: '2027-12-31' }), null, at('2028-01-01T00:00:00'))).toBeNull();
  });
  it.each([
    ['2027-02-01T10:00:00', { unit: 'day', count: 5 }],
    ['2027-02-05T00:00:00', { unit: 'day', count: 1 }],
    ['2027-02-05T00:30:00', { unit: 'hour', count: 24 }],
    ['2027-02-05T22:59:00', { unit: 'hour', count: 2 }],
    ['2027-02-05T23:15:00', { unit: 'minute', count: 45 }],
    ['2027-02-05T23:59:30', { unit: 'minute', count: 1 }],
    ['2027-02-06T00:00:00', undefined],
    ['2027-02-08T09:00:00', undefined],
  ])('counts down to the main day at %s', (time, expected) => {
    expect(left({ countdown: 'mainDay' }, '2027-02-06', time)).toEqual(expected);
  });
  it('counts down to the end of the last day', () => {
    expect(left({ countdown: 'until', until: '2027-12-31' }, null, '2027-12-31T10:00:00')).toEqual({ unit: 'hour', count: 14 });
  });
  it('has no countdown without a day to count to', () => {
    expect(noticeContent(notice({ countdown: 'until' }), null, 0)).toEqual({ text: 'Hello' });
    expect(noticeContent(notice({ countdown: 'mainDay' }), null, 0)).toEqual({ text: 'Hello' });
  });
});

describe('nextMainDay', () => {
  const tet = OCCASIONS.find(({ id }) => id === 'tet')!;
  const day = (date: string) => nextMainDay(tet, defaultConfig().occasions.tet!, new Date(`${date}T10:00:00`));
  it('stays on this year until the occasion is over', () => {
    expect(day('2027-02-01')).toBe('2027-02-06');
    expect(day('2027-02-12')).toBe('2027-02-06');
    expect(day('2027-02-13')).toBe('2028-01-26');
  });
});

describe('a notice in a config', () => {
  const read = (values: object) => readConfig({ version: 1, occasions: { tet: { notice: values } } });
  it('is empty by default', () => {
    expect(defaultConfig().occasions.tet!.notice).toEqual(notice({ text: '' }));
  });
  it('becomes one line', () => {
    expect(read({ text: '  Closed\n\tfor \u0000 Tet ' }).config.occasions.tet!.notice.text).toBe('Closed for Tet');
  });
  it('is cut at the limit, counting an emoji as one', () => {
    const { config, issues } = read({ text: '🎉'.repeat(121) });
    expect(config.occasions.tet!.notice.text).toBe('🎉'.repeat(120));
    expect(issues).toMatchObject([{ path: 'occasions.tet.notice.text', code: 'outOfRange' }]);
    expect(read({ text: '🎉'.repeat(120) }).issues).toEqual([]);
  });
  it.each(['2027-02-30', '2027-2-1', '12/02/2027', 'tomorrow', 20270212, null])('refuses %s as a day', (until) => {
    const { config, issues } = read({ until });
    expect(config.occasions.tet!.notice.until).toBe('');
    expect(issues).toHaveLength(1);
  });
});

describe('the color behind a notice', () => {
  const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  it.each(OCCASIONS.map(({ id, color }) => [id, color]))('of %s keeps white text readable', (_id, color) => {
    const [r, g, b] = [1, 3, 5].map((i) => linear(parseInt(color!.slice(i, i + 2), 16) / 255));
    expect(1.05 / (0.2126 * r! + 0.7152 * g! + 0.0722 * b! + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
});
