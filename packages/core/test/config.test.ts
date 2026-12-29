import { describe, expect, it } from 'vitest';
import schema from '../config.schema.json' with { type: 'json' };
import { BANNER_FIELDS, NOTICE_FIELDS, STYLE_FIELDS, TOGGLE_FIELDS, defaultConfig, describeIssue, readConfig, styleFor } from '../src/config.js';
import { OCCASIONS, type Occasion } from '../src/occasions/index.js';

const read = (input: unknown) => readConfig(input);
const paths = (input: unknown) => read(input).issues.map(({ path, code }) => `${path}:${code}`);

/** The part of a JSON schema property that this package has to agree with. */
function rules(property: Record<string, unknown>) {
  const items = property.items as { enum?: unknown } | undefined;
  return {
    default: property.default,
    min: property.minimum,
    max: property.maximum,
    values: property.enum ?? items?.enum,
  };
}

describe('fields', () => {
  const pairs = [
    ...Object.entries(STYLE_FIELDS).map(([key, field]) => [key, field, schema.$defs.style.properties] as const),
    ...Object.entries(TOGGLE_FIELDS).map(([key, field]) => [key, field, schema.properties.visitorToggle.properties] as const),
  ];
  it.each(pairs)('%s follows the published schema', (key, field, properties) => {
    const own = { ...field, type: undefined };
    expect(own).toEqual(JSON.parse(JSON.stringify(rules((properties as Record<string, Record<string, unknown>>)[key]!))));
  });

  it('knows every field of the schema', () => {
    expect(Object.keys(STYLE_FIELDS)).toEqual(Object.keys(schema.$defs.style.properties));
    expect(Object.keys(NOTICE_FIELDS)).toEqual(Object.keys(schema.$defs.notice.properties));
  });

  it('has the fields of the schema for a banner', () => {
    const { countdown, from, ...shared } = schema.$defs.banner.properties;
    expect(Object.keys(BANNER_FIELDS)).toEqual(Object.keys(schema.$defs.banner.properties));
    expect([BANNER_FIELDS.countdown.values, BANNER_FIELDS.countdown.default]).toEqual([countdown.enum, countdown.default]);
    expect(BANNER_FIELDS.from.default).toBe(from.default);
    expect(schema.$defs.notice.properties).toMatchObject(shared);
  });
  it('has the limits of the schema for a notice', () => {
    const { text, until, countdown, position, color, opacity, textSize } = schema.$defs.notice.properties;
    expect([NOTICE_FIELDS.text.max, NOTICE_FIELDS.text.default, NOTICE_FIELDS.until.default]).toEqual([text.maxLength, text.default, until.default]);
    expect([NOTICE_FIELDS.countdown.values, NOTICE_FIELDS.position.values]).toEqual([countdown.enum, position.enum]);
    expect(NOTICE_FIELDS.color.default).toBe(color.default);
    expect([NOTICE_FIELDS.opacity.min, NOTICE_FIELDS.opacity.max, NOTICE_FIELDS.opacity.default]).toEqual([opacity.minimum, opacity.maximum, opacity.default]);
    expect([NOTICE_FIELDS.textSize.values, NOTICE_FIELDS.textSize.default]).toEqual([textSize.enum, textSize.default]);
    expect([NOTICE_FIELDS.countdown.default, NOTICE_FIELDS.position.default]).toEqual([countdown.default, position.default]);
  });

  it.each(OCCASIONS.map(({ id }) => id))('%s has the default days of the schema', (id) => {
    const { daysBefore, daysAfter } = schema.properties.occasions.properties[id as 'tet'].properties;
    const settings = defaultConfig().occasions[id]!;
    expect([settings.daysBefore, settings.daysAfter]).toEqual([daysBefore.default, daysAfter.default]);
  });
});

describe('readConfig', () => {
  it('accepts an empty config of the current version without a problem', () => {
    const { config, issues } = read({ version: 1 });
    expect(issues).toEqual([]);
    expect(config.style.opacity).toBe(60);
    expect(config.mode).toBe('auto');
  });

  it('moves numbers to the nearest limit and names the field', () => {
    const { config, issues } = read({ version: 1, style: { opacity: 150, edgeWidth: 1 } });
    expect(config.style).toMatchObject({ opacity: 100, edgeWidth: 5 });
    expect(issues.map(describeIssue)).toEqual([
      '"style.opacity" is out of range, using 100',
      '"style.edgeWidth" is out of range, using 5',
    ]);
  });

  it('uses the default for a value of the wrong type', () => {
    const { config } = read({ version: 1, style: { opacity: '80', density: 'huge', motion: 1, frameSides: ['top', 'middle'] } });
    expect(config.style).toEqual(defaultConfig().style);
  });

  it('ignores unknown fields and names them', () => {
    expect(paths({ version: 1, colour: 'red', style: { font: 1 }, occasions: { easter: {} } })).toEqual([
      'colour:unknownField',
      'occasions.easter:unknownField',
      'style.font:unknownField',
    ]);
  });

  it('falls back to automatic mode when the fixed occasion is missing or unknown', () => {
    expect(read({ version: 1, mode: 'fixed' }).config.mode).toBe('auto');
    expect(read({ version: 1, mode: 'fixed', fixedOccasion: 'easter' }).config.mode).toBe('auto');
    expect(read({ version: 1, mode: 'fixed', fixedOccasion: 'tet' }).config).toMatchObject({ mode: 'fixed', fixedOccasion: 'tet' });
  });

  it('prefers the occasion, then the shared style, then the default', () => {
    const { config } = read({ version: 1, style: { density: 'medium' }, occasions: { tet: { style: { density: 'high' } } } });
    expect(styleFor(config, 'tet').density).toBe('high');
    expect(styleFor(config, 'christmas').density).toBe('medium');
    expect(styleFor(config, 'tet').speed).toBe('slow');
  });

  it('uses the shared style when an override is not allowed', () => {
    const { config } = read({ version: 1, style: { density: 'medium' }, occasions: { tet: { style: { density: 'huge' } } } });
    expect(styleFor(config, 'tet').density).toBe('medium');
  });

  it('reads what it understands from a newer version and asks for an upgrade', () => {
    const { config, issues } = read({ version: 9, style: { opacity: 30 } });
    expect(config.style.opacity).toBe(30);
    expect(issues.map(describeIssue).join()).toContain('upgrade');
  });

  it('upgrades an older version step by step', () => {
    const { config, issues } = readConfig({ version: 0, look: { opacity: 25 } }, OCCASIONS, {
      0: ({ look }) => ({ version: 1, style: look }),
    });
    expect(config.style.opacity).toBe(25);
    expect(issues).toEqual([]);
  });

  it('knows an added occasion without a change here', () => {
    const extra = { ...OCCASIONS[0]!, id: 'harvest', daysBefore: 3, daysAfter: 2 } satisfies Occasion;
    const { config, issues } = readConfig({ version: 1, occasions: { harvest: { daysAfter: 4 } } }, [...OCCASIONS, extra]);
    expect(issues).toEqual([]);
    expect(config.occasions.harvest).toMatchObject({ enabled: true, daysBefore: 3, daysAfter: 4 });
  });

  // Everything below must end in a complete config made of listed values only.
  const hostile: [string, unknown][] = [
    ['null', null],
    ['a list', []],
    ['text', 'alert(1)'],
    ['wrong containers', { version: 1, style: [], occasions: 3, visitorToggle: 'x' }],
    ['null containers', { version: 1, style: null, occasions: { tet: null }, visitorToggle: null }],
    ['markup', { version: 1, mode: '<img src=x onerror=alert(1)>', style: { area: 'javascript:alert(1)' } }],
    ['an address', { version: 1, fixedOccasion: 'https://example.com/x.js', style: { frameSides: ['https://example.com'] } }],
    ['prototype keys', JSON.parse('{"version":1,"__proto__":{"mode":"off"},"style":{"__proto__":{"opacity":1},"constructor":1}}')],
    ['huge numbers', { version: Infinity, style: { opacity: 1e308 }, occasions: { tet: { daysBefore: -1e308 } } }],
    ['a notice of the wrong kind', { version: 1, occasions: { tet: { notice: 'hello' } } }],
    ['wrong values in a notice', { version: 1, occasions: { tet: { notice: { text: ['a'], until: '2027-02-30', countdown: 1, position: 'left' } } } }],
    ['fractions', { version: 1, style: { opacity: 60.5 }, occasions: { tet: { daysAfter: 0.1 } } }],
  ];
  it.each(hostile)('stays safe with %s', (_name, input) => {
    const { config, issues } = read(input);
    expect(issues.length).toBeGreaterThan(0);
    expect(read(config).issues).toEqual([]);
    expect(JSON.stringify(config)).not.toMatch(/alert|example|[<>:]\/\//);
    expect(({} as Record<string, unknown>).mode).toBeUndefined();
  });
});

describe('unusual numbers', () => {
  it('moves a fraction outside the limits to the nearest limit', () => {
    const { config, issues } = readConfig({ version: 1, style: { opacity: 150.5, edgeWidth: 12.5 } });
    expect(config.style).toMatchObject({ opacity: 100, edgeWidth: 15 });
    expect(issues.map(({ code }) => code)).toEqual(['outOfRange', 'wrongValue']);
  });
  it('reports a version that never existed', () => {
    expect(readConfig({ version: 0 }).issues).toEqual([{ path: 'version', code: 'wrongValue', used: 1 }]);
  });
});
