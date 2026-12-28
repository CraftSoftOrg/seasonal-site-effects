import { describe, expect, it } from 'vitest';
import { defaultConfig, readConfig } from '../src/config.js';
import { nextMainDay } from '../src/calendar.js';
import { BANNER_COLOR, mayShow, noticeContent, noticeInk, noticesFor, type NoticeSettings } from '../src/notice.js';
import { OCCASIONS } from '../src/occasions/index.js';

const notice = (values: Partial<NoticeSettings>): NoticeSettings => ({ ...defaultConfig().occasions.tet!.notice, from: '', mainDay: null, text: 'Hello', ...values });
const at = (time: string) => new Date(time).getTime();
const left = (values: Partial<NoticeSettings>, mainDay: string | null, time: string) => noticeContent(notice({ ...values, mainDay }), at(time))?.left;

describe('noticeContent', () => {
  it('says nothing without a text', () => {
    expect(noticeContent(notice({ text: '' }), 0)).toBeNull();
  });
  it('shows through the last day and not a moment longer', () => {
    expect(noticeContent(notice({ until: '2027-12-31' }), at('2027-12-31T23:59:59'))).toEqual({ text: 'Hello' });
    expect(noticeContent(notice({ until: '2027-12-31' }), at('2028-01-01T00:00:00'))).toBeNull();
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
    expect(noticeContent(notice({ countdown: 'until' }), 0)).toEqual({ text: 'Hello' });
    expect(noticeContent(notice({ countdown: 'mainDay' }), 0)).toEqual({ text: 'Hello' });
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
    expect(defaultConfig().occasions.tet!.notice).toMatchObject({ text: '', until: '', countdown: 'none', position: 'bottom', color: '', opacity: 100, textSize: 'medium' });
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

describe('the look of a notice in a config', () => {
  const read = (values: object) => readConfig({ version: 1, occasions: { tet: { notice: values } } });
  it('takes the place names of older configs', () => {
    for (const position of ['top', 'bottom']) expect(read({ position })).toMatchObject({ issues: [], config: { occasions: { tet: { notice: { position } } } } });
  });
  it('takes a color in any case', () => {
    const { config, issues } = read({ color: '#FFEE99' });
    expect([config.occasions.tet!.notice.color, issues]).toEqual(['#ffee99', []]);
  });
  it.each(['red', '#fff', '#12345g', '#ffee99;position:static', 'url(//x)', '#ffee99\n', 0xffee99, null])('refuses %j as a color', (color) => {
    const { config, issues } = read({ color });
    expect(config.occasions.tet!.notice.color).toBe('');
    expect(issues).toMatchObject([{ path: 'occasions.tet.notice.color', code: 'wrongValue' }]);
  });
  it('keeps the background visible', () => {
    expect(read({ opacity: 0 }).config.occasions.tet!.notice.opacity).toBe(40);
  });
});

describe('noticeInk', () => {
  it.each(OCCASIONS.map(({ id, color }) => [id, color]))('is white and readable on the color of %s', (_id, color) => {
    const { ink, contrast } = noticeInk(color!, 100);
    expect(ink).toBe('#fff');
    expect(contrast).toBeGreaterThanOrEqual(4.5);
  });
  it('is black on a light color', () => {
    expect(noticeInk('#ffee99', 100).ink).toBe('#000');
  });
  it('knows the contrast of white on black, and of black on white', () => {
    expect(noticeInk('#000000', 100)).toEqual({ ink: '#fff', contrast: 21 });
    expect(noticeInk('#ffffff', 100)).toEqual({ ink: '#000', contrast: 21 });
  });
  // Calculated separately with the WCAG formula.
  it.each([
    ['#b3202a', 100, '#fff', 6.65],
    ['#b3202a', 40, '#fff', 2.06],
    ['#ffee99', 40, '#000', 3.28],
    ['#0000ff', 100, '#fff', 8.59],
    ['#ff0000', 100, '#000', 5.25],
  ])('%s at %i%% has %s words with contrast %f', (color, opacity, ink, contrast) => {
    const result = noticeInk(color, opacity);
    expect(result.ink).toBe(ink);
    expect(result.contrast).toBeCloseTo(contrast, 2);
  });
  it('is readable on every solid color', () => {
    const levels = Array.from({ length: 16 }, (_, i) => (i * 17).toString(16).padStart(2, '0'));
    const worst = Math.min(...levels.flatMap((r) => levels.flatMap((g) => levels.map((b) => noticeInk(`#${r}${g}${b}`, 100).contrast))));
    expect(worst).toBeGreaterThanOrEqual(4.5);
  });
  it('counts the page behind a see-through background', () => {
    expect(noticeInk('#b3202a', 100).contrast).toBeGreaterThan(noticeInk('#b3202a', 80).contrast);
    expect(noticeInk('#b3202a', 40).contrast).toBeLessThan(4.5);
  });
});

describe('a banner for any time', () => {
  const tet = OCCASIONS.find(({ id }) => id === 'tet')!;
  const texts = (input: object, occasion: typeof tet | null) =>
    noticesFor(readConfig({ version: 1, ...input }).config, occasion, new Date(at('2027-02-01T10:00:00'))).map(({ text }) => text);

  it('starts on its first day and ends after its last', () => {
    const banner = notice({ from: '2027-03-02', until: '2027-03-04' });
    expect(noticeContent(banner, at('2027-03-01T23:59:59'))).toBeNull();
    expect(noticeContent(banner, at('2027-03-02T00:00:00'))).toEqual({ text: 'Hello' });
    expect(noticeContent(banner, at('2027-03-04T23:59:59'))).toEqual({ text: 'Hello' });
    expect(noticeContent(banner, at('2027-03-05T00:00:00'))).toBeNull();
  });
  it('knows whether it can still show', () => {
    const now = at('2027-03-01T10:00:00');
    expect(mayShow(notice({}), now)).toBe(true);
    expect(mayShow(notice({ from: '2027-03-02' }), now)).toBe(true);
    expect(mayShow(notice({ from: '2027-03-05', until: '2027-03-04' }), now)).toBe(false);
    expect(mayShow(notice({ until: '2027-02-28' }), now)).toBe(false);
    expect(mayShow(notice({ text: '' }), now)).toBe(false);
  });
  it('comes after the notice of the occasion', () => {
    const input = { banner: { text: 'Always' }, occasions: { tet: { notice: { text: 'Tet' } } } };
    expect(texts(input, tet)).toEqual(['Tet', 'Always']);
    expect(texts(input, null)).toEqual(['Always']);
  });
  it('has a readable color of its own', () => {
    const [banner] = noticesFor(defaultConfig(), null, new Date());
    expect(banner!.color).toBe(BANNER_COLOR);
    expect(noticeInk(BANNER_COLOR, 100).contrast).toBeGreaterThanOrEqual(4.5);
  });
  it('is checked like the rest of the config', () => {
    const { config, issues } = readConfig({ version: 1, banner: { text: ' Hi\n', from: '2027-02-30', countdown: 'mainDay', color: 'red', size: 1 } });
    expect(config.banner).toEqual({ ...defaultConfig().banner, text: 'Hi' });
    expect(issues.map(({ path }) => path)).toEqual(['banner.from', 'banner.countdown', 'banner.color', 'banner.size']);
    expect(readConfig({ version: 1, banner: 'Hi' })).toMatchObject({ issues: [{ path: 'banner', code: 'notObject' }], config: { banner: { text: '' } } });
  });
});
