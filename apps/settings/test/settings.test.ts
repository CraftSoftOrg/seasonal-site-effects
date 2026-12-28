import { describe, expect, it } from 'vitest';
import { defaultConfig, readConfig } from '../../../packages/core/src/settings.js';
import en from '../src/en.json' with { type: 'json' };
import { formatDate, translator } from '../src/i18n.js';
import { faintBanners, openText, readingWarnings, toText } from '../src/settings.js';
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
