import { describe, expect, it } from 'vitest';
import { defaultConfig, readConfig } from '../../../packages/core/src/settings.js';
import en from '../src/en.json' with { type: 'json' };
import { formatDate, translator } from '../src/i18n.js';
import { bannerNotes, faintBanners, openText, readingWarnings, toText } from '../src/settings.js';
import vi from '../src/vi.json' with { type: 'json' };

const config = (input: object) => readConfig({ version: 1, ...input }).config;

describe('texts', () => {
  it('has every text in both languages', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(vi).sort());
    for (const text of [...Object.values(vi), ...Object.values(en)]) expect(text.trim()).not.toBe('');
  });
  it('uses the same placeholders in both languages', () => {
    const names = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const key of Object.keys(vi) as (keyof typeof vi)[]) expect(names(en[key]), key).toEqual(names(vi[key]));
  });
  it('fills in values and dates', () => {
    expect(translator('vi')('period', { start: 'a', end: 'b' })).toBe('Lần tới: a đến b');
    expect(formatDate('2027-01-23', 'vi')).toBe('23/01/2027');
    expect(formatDate('2027-01-23', 'en')).toBe('23 Jan 2027');
  });
});

describe('copied text', () => {
  const samples = {
    defaults: defaultConfig(),
    fixed: config({ mode: 'fixed', fixedOccasion: 'tet' }),
    changed: config({
      mode: 'off',
      style: { opacity: 35, area: 'edge', frameSides: ['left', 'bottom'], motion: false },
      visitorToggle: { visible: false, corner: 'top-left' },
      banner: { text: 'Free delivery', from: '2027-01-02', until: '2027-03-04', countdown: 'until', position: 'top', color: '#102030', opacity: 80, textSize: 'small' },
      occasions: { tet: { daysBefore: 3, style: { density: 'high' } }, christmas: { enabled: false, notice: { text: 'Sale <b>50%</b>', until: '2027-12-24', countdown: 'until', position: 'top-right', color: '#ffee99', opacity: 70, textSize: 'large' } } },
    }),
  };
  it.each(Object.entries(samples))('opens again with the same settings: %s', (_name, sample) => {
    expect(openText(toText(sample))).toEqual({ config: sample });
  });
});

it('leaves empty notices out of the copied text', () => {
  expect(toText(defaultConfig())).not.toMatch(/notice|banner/);
  expect(toText(config({ occasions: { tet: { notice: { text: 'Hi' } } } })).match(/"notice"/g)).toHaveLength(1);
});

describe('openText', () => {
  it('reports text that is not a config', () => {
    expect(openText('hello')).toEqual({ problem: 'notJson' });
    expect(openText('{"version": 1,')).toEqual({ problem: 'notJson' });
    expect(openText('')).toEqual({ problem: 'notJson' });
    expect(openText('[]')).toMatchObject({ problem: 'issues' });
  });
  it('names every wrong field', () => {
    expect(openText('{"version":1,"style":{"opacity":150,"colour":"red"}}')).toMatchObject({
      issues: [{ path: 'style.opacity', used: 100 }, { path: 'style.colour' }],
    });
  });
});

describe('readingWarnings', () => {
  it('warns above 80% only', () => {
    expect(readingWarnings(config({ style: { opacity: 80 } }))).toEqual([]);
    expect(readingWarnings(config({ style: { opacity: 81 } }))).toEqual(['opacity']);
  });
  it('warns about many pieces on the whole screen only', () => {
    expect(readingWarnings(config({ style: { density: 'high' } }))).toEqual(['density']);
    expect(readingWarnings(config({ style: { density: 'high', area: 'edge' } }))).toEqual([]);
  });
  it('looks at the values of a single occasion too', () => {
    expect(readingWarnings(config({ occasions: { tet: { style: { opacity: 100 } } } }))).toEqual(['opacity']);
  });
});

it('names the notices that may be hard to read, only when they say something and are not over', () => {
  const faint = (notice: object) => faintBanners(config({ occasions: { tet: { notice }, christmas: { notice: { text: 'Hi' } } } }), '2027-02-01');
  expect(faint({ text: 'Hi', opacity: 40 })).toEqual(['tet']);
  expect(faint({ text: 'Hi', opacity: 40, until: '2027-02-01' })).toEqual(['tet']);
  expect(faint({ text: 'Hi', opacity: 40, until: '2027-01-31' })).toEqual([]);
  expect(faint({ text: 'Hi' })).toEqual([]);
  expect(faint({ opacity: 40 })).toEqual([]);
  expect(faintBanners(config({ banner: { text: 'Hi', opacity: 40 } }), '2027-02-01')).toEqual(['always']);
});

describe('what the page says about a banner', () => {
  const today = '2026-12-27';
  const notes = (input: object, id: string, start?: string) => bannerNotes(config(input), id, today, () => start).map(({ key, occasions }) => [key, ...(occasions ?? [])].join(' '));
  const banner = { text: 'Any' };
  const own = (id: string, notice: object = {}, rest: object = {}) => ({ occasions: { [id]: { notice: { text: 'Own', ...notice }, ...rest } } });

  it('says nothing when it simply shows', () => {
    expect(notes({ banner }, 'always')).toEqual([]);
    expect(notes({}, 'always')).toEqual([]);
    expect(notes(own('tet'), 'tet', '2027-01-23')).toEqual([]);
  });
  it('knows the days of the banner for any time', () => {
    expect(notes({ banner: { ...banner, from: '2026-12-28' } }, 'always')).toEqual(['banner.starts']);
    expect(notes({ banner: { ...banner, until: '2026-12-26' } }, 'always')).toEqual(['banner.expired']);
    expect(notes({ banner: { ...banner, from: '2027-02-02', until: '2027-02-01' } }, 'always')).toEqual(['banner.reversed']);
  });
  it('names only occasions that really replace it', () => {
    expect(notes({ banner, ...own('tet') }, 'always')).toEqual(['banner.replaced tet']);
    expect(notes({ banner, ...own('summer') }, 'always')).toEqual([]);
    expect(notes({ banner, ...own('summer', {}, { enabled: true }) }, 'always')).toEqual(['banner.replaced summer']);
    expect(notes({ banner, ...own('tet', { until: today }) }, 'always', '2026-12-20')).toEqual(['banner.replaced tet']);
    expect(notes({ banner, ...own('tet', { until: '2027-01-10' }) }, 'always', '2027-01-23')).toEqual([]);
    expect(notes({ banner, ...own('tet', { until: '2026-12-26' }) }, 'always')).toEqual([]);
    expect(notes({ banner, mode: 'off', ...own('tet') }, 'always')).toEqual([]);
    expect(notes({ banner, mode: 'fixed', fixedOccasion: 'tet', ...own('tet') }, 'always', '2027-01-23')).toEqual(['banner.hidden tet']);
    expect(notes({ banner, mode: 'fixed', fixedOccasion: 'summer', ...own('tet') }, 'always')).toEqual([]);
  });
  it('does not promise a first day while another banner is always shown', () => {
    const input = { banner: { ...banner, from: '2027-03-01' }, mode: 'fixed', fixedOccasion: 'tet', ...own('tet') };
    expect(notes(input, 'always')).toEqual(['banner.hidden tet']);
  });
  it('says which banner an occasion without its own gets', () => {
    expect(notes({ banner }, 'tet', '2027-01-23')).toEqual(['banner.fallback tet']);
    expect(notes({ banner: { ...banner, from: '2027-01-10' } }, 'tet', '2027-01-23')).toEqual(['banner.fallback tet']);
    expect(notes({ banner: { ...banner, from: '2027-03-01' } }, 'tet', '2027-01-23')).toEqual([]);
    expect(notes({ banner: { ...banner, until: '2027-01-10' } }, 'tet', '2027-01-23')).toEqual([]);
    expect(notes({}, 'tet', '2027-01-23')).toEqual([]);
  });
  it('says why the banner of an occasion does not show', () => {
    expect(notes({ banner, ...own('tet', { until: '2026-12-26' }) }, 'tet', '2027-01-23')).toEqual(['banner.expired', 'banner.instead tet']);
    expect(notes(own('tet', { until: '2027-01-10' }), 'tet', '2027-01-23')).toEqual(['banner.expiresFirst tet']);
    expect(notes({ banner, ...own('summer') }, 'summer', '2027-06-01')).toEqual(['banner.notShowing.auto summer']);
    expect(notes({ mode: 'fixed', fixedOccasion: 'tet', ...own('christmas') }, 'christmas')).toEqual(['banner.notShowing.fixed christmas']);
    expect(notes({ mode: 'off', ...own('tet') }, 'tet')).toEqual(['banner.notShowing.off tet']);
  });
});
