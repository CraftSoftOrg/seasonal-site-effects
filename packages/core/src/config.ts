import { OCCASIONS, type Occasion } from './occasions/index.js';

export const CONFIG_VERSION = 1;

type Field =
  | { type: 'boolean'; default: boolean }
  | { type: 'integer'; min: number; max: number; default: number }
  | { type: 'enum'; values: readonly string[]; default: string }
  | { type: 'list'; values: readonly string[]; default: readonly string[] }
  | { type: 'text'; max: number; default: string }
  /** YYYY-MM-DD, or empty for none. */
  | { type: 'date'; default: string }
  /** #rrggbb, or empty for the usual color. */
  | { type: 'color'; default: string };

type ValueOf<F> = F extends { type: 'boolean' }
  ? boolean
  : F extends { type: 'integer' }
    ? number
    : F extends { type: 'enum'; values: readonly (infer V)[] }
      ? V
      : F extends { type: 'list'; values: readonly (infer V)[] }
        ? V[]
        : F extends { type: 'text' | 'date' | 'color' }
          ? string
          : never;
type Values<T> = { -readonly [K in keyof T]: ValueOf<T[K]> };

/** Allowed values and defaults of every style field. The settings page reads this table too. */
export const STYLE_FIELDS = {
  opacity: { type: 'integer', min: 0, max: 100, default: 60 },
  area: { type: 'enum', values: ['full', 'edge'], default: 'full' },
  edgeWidth: { type: 'integer', min: 5, max: 40, default: 15 },
  motion: { type: 'boolean', default: true },
  density: { type: 'enum', values: ['low', 'medium', 'high'], default: 'low' },
  speed: { type: 'enum', values: ['slow', 'medium', 'fast'], default: 'slow' },
  size: { type: 'enum', values: ['small', 'medium', 'large'], default: 'medium' },
  frame: { type: 'boolean', default: true },
  frameSides: { type: 'list', values: ['top', 'right', 'bottom', 'left'], default: ['top'] },
  /** The frame opens little by little as the visitor reads down the page. */
  bloom: { type: 'boolean', default: false },
  showOnMobile: { type: 'boolean', default: true },
} as const satisfies Record<string, Field>;

export const TOGGLE_FIELDS = {
  visible: { type: 'boolean', default: true },
  corner: { type: 'enum', values: ['top-left', 'top-right', 'bottom-left', 'bottom-right'], default: 'bottom-right' },
} as const satisfies Record<string, Field>;

/** A message from the owner that shows together with one occasion. */
export const NOTICE_FIELDS = {
  text: { type: 'text', max: 120, default: '' },
  until: { type: 'date', default: '' },
  countdown: { type: 'enum', values: ['none', 'mainDay', 'until'], default: 'none' },
  /** In the middle of the edge on narrow screens, whatever the side. */
  position: { type: 'enum', values: ['top-left', 'top', 'top-right', 'bottom-left', 'bottom', 'bottom-right'], default: 'bottom' },
  color: { type: 'color', default: '' },
  /** Of the background only; the words stay solid. */
  opacity: { type: 'integer', min: 40, max: 100, default: 100 },
  textSize: { type: 'enum', values: ['small', 'medium', 'large'], default: 'medium' },
} as const satisfies Record<string, Field>;

const { text, until, position, color, opacity, textSize } = NOTICE_FIELDS;
/** A message that shows at any time, with or without an occasion. */
export const BANNER_FIELDS = {
  text,
  /** The first day it shows; empty for at once. */
  from: { type: 'date', default: '' },
  until,
  countdown: { type: 'enum', values: ['none', 'until'], default: 'none' },
  position,
  color,
  opacity,
  textSize,
} as const satisfies Record<string, Field>;

export const MODES = ['auto', 'fixed', 'off'] as const;
export const DAY_LIMITS = { min: 0, max: 45 } as const;
const SEASON_DAYS_AFTER = { min: 0, max: 91 } as const;
export const daysAfterLimits = ({ kind }: Occasion): { min: number; max: number } =>
  kind === 'season' ? SEASON_DAYS_AFTER : DAY_LIMITS;

export type Style = Values<typeof STYLE_FIELDS>;
export type VisitorToggle = Values<typeof TOGGLE_FIELDS>;
export type Notice = Values<typeof NOTICE_FIELDS>;
export type Banner = Values<typeof BANNER_FIELDS>;
export type Mode = (typeof MODES)[number];
export interface OccasionSettings {
  enabled: boolean;
  daysBefore: number;
  daysAfter: number;
  /** Only the fields that differ from the shared style. */
  style: Partial<Style>;
  notice: Notice;
}
export interface SiteConfig {
  version: typeof CONFIG_VERSION;
  mode: Mode;
  fixedOccasion?: string;
  style: Style;
  visitorToggle: VisitorToggle;
  banner: Banner;
  occasions: Record<string, OccasionSettings>;
}

export type IssueCode =
  | 'notObject'
  | 'unknownField'
  | 'wrongValue'
  | 'outOfRange'
  | 'missingVersion'
  | 'newerVersion'
  | 'missingOccasion';

/** One problem in a config. `used` is the value that replaces the bad one. */
export interface ConfigIssue {
  path: string;
  code: IssueCode;
  used?: unknown;
}

type Raw = Record<string, unknown>;
type Report = (path: string, code: IssueCode, used?: unknown) => void;

const isObject = (value: unknown): value is Raw => typeof value === 'object' && value !== null && !Array.isArray(value);

/** One line without control characters, so what is counted is what shows. */
const oneLine = (text: string): string => text.replace(/[\s\p{Cc}]+/gu, ' ').trim();
function isDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}
const copy = <T>(value: T): T => (Array.isArray(value) ? ([...value] as T) : value);

function readValue(field: Field, value: unknown, path: string, fallback: unknown, report: Report): unknown {
  switch (field.type) {
    case 'boolean':
      if (typeof value === 'boolean') return value;
      break;
    case 'integer':
      if (Number.isFinite(value)) {
        const used = Math.min(field.max, Math.max(field.min, value as number));
        if (used !== value) report(path, 'outOfRange', used);
        if (Number.isInteger(used)) return used;
      }
      break;
    case 'enum':
      if (field.values.includes(value as string)) return value;
      break;
    case 'list':
      if (Array.isArray(value) && value.every((item) => field.values.includes(item))) return [...new Set(value)];
      break;
    case 'text':
      if (typeof value === 'string') {
        const line = oneLine(value);
        const characters = [...line];
        if (characters.length <= field.max) return line;
        const used = characters.slice(0, field.max).join('').trim();
        report(path, 'outOfRange', used);
        return used;
      }
      break;
    case 'date':
      if (value === '' || (typeof value === 'string' && isDate(value))) return value;
      break;
    case 'color':
      if (typeof value === 'string' && /^(#[0-9a-f]{6})?$/i.test(value)) return value.toLowerCase();
  }
  report(path, 'wrongValue', fallback);
  return copy(fallback);
}

/** Reads the known fields that are present. A bad value becomes `fallback[key]`, or is left out when there is none. */
function readFields(fields: Record<string, Field>, raw: unknown, path: string, fallback: Raw, report: Report): Raw {
  const result: Raw = {};
  if (raw === undefined) return result;
  if (!isObject(raw)) {
    report(path, 'notObject');
    return result;
  }
  for (const [key, value] of Object.entries(raw)) {
    const field = Object.hasOwn(fields, key) ? fields[key] : undefined;
    if (!field) report(`${path}.${key}`, 'unknownField');
    else {
      const read = readValue(field, value, `${path}.${key}`, fallback[key], report);
      if (read !== undefined) result[key] = read;
    }
  }
  return result;
}

const defaultsOf = (fields: Record<string, Field>): Raw =>
  Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, copy(field.default)]));

type Migration = (raw: Raw) => Raw;
/** Key: the old version. Value: turns a config of that version into the next one. */
const MIGRATIONS: Record<number, Migration> = {};

function upgrade(raw: Raw, migrations: Record<number, Migration>, report: Report): Raw {
  let { version } = raw;
  if (!Number.isInteger(version)) {
    report('version', 'missingVersion', CONFIG_VERSION);
    return raw;
  }
  if ((version as number) > CONFIG_VERSION) report('version', 'newerVersion');
  if ((version as number) < CONFIG_VERSION && !migrations[version as number]) report('version', 'wrongValue', CONFIG_VERSION);
  let result = raw;
  while (migrations[version as number]) {
    result = migrations[version as number]!(result);
    version = (version as number) + 1;
  }
  return result;
}

/**
 * Turns anything into a complete, safe config and lists every problem found.
 * Only booleans, integers, dates, colors, names from fixed lists and the text of a banner or notice get through.
 * That text is only ever shown as text, so a config can never carry code or addresses that do something.
 */
export function readConfig(
  input: unknown,
  occasions: readonly Occasion[] = OCCASIONS,
  migrations = MIGRATIONS,
): { config: SiteConfig; issues: ConfigIssue[] } {
  const issues: ConfigIssue[] = [];
  const report: Report = (path, code, used) => issues.push({ path, code, ...(used === undefined ? {} : { used }) });

  let raw: Raw = {};
  if (isObject(input)) raw = upgrade(input, migrations, report);
  else report('', 'notObject');

  const known = ['version', 'mode', 'fixedOccasion', 'style', 'visitorToggle', 'banner', 'occasions'];
  for (const key of Object.keys(raw)) if (!known.includes(key)) report(key, 'unknownField');

  const ids = occasions.map(({ id }) => id);
  let mode: Mode = 'auto';
  if (raw.mode !== undefined) {
    mode = readValue({ type: 'enum', values: MODES, default: 'auto' }, raw.mode, 'mode', 'auto', report) as Mode;
  }
  let fixedOccasion: string | undefined;
  if (raw.fixedOccasion !== undefined) {
    if (ids.includes(raw.fixedOccasion as string)) fixedOccasion = raw.fixedOccasion as string;
    else report('fixedOccasion', 'wrongValue');
  }
  if (mode === 'fixed' && !fixedOccasion) {
    report('fixedOccasion', 'missingOccasion');
    mode = 'auto';
  }

  const styleDefaults = defaultsOf(STYLE_FIELDS);
  const noticeDefaults = defaultsOf(NOTICE_FIELDS);
  const bannerDefaults = defaultsOf(BANNER_FIELDS);
  const toggleDefaults = defaultsOf(TOGGLE_FIELDS);
  const rawOccasions = raw.occasions === undefined ? {} : raw.occasions;
  if (!isObject(rawOccasions)) report('occasions', 'notObject');
  else for (const key of Object.keys(rawOccasions)) if (!ids.includes(key)) report(`occasions.${key}`, 'unknownField');

  const settings = occasions.map((occasion) => {
    const path = `occasions.${occasion.id}`;
    const fields: Record<string, Field> = {
      enabled: { type: 'boolean', default: occasion.kind === 'holiday' },
      daysBefore: { type: 'integer', ...DAY_LIMITS, default: occasion.daysBefore },
      daysAfter: { type: 'integer', ...daysAfterLimits(occasion), default: occasion.daysAfter },
    };
    const own = isObject(rawOccasions) && Object.hasOwn(rawOccasions, occasion.id) ? rawOccasions[occasion.id] : undefined;
    const { style, notice, ...rest } = isObject(own) ? own : {};
    if (own !== undefined && !isObject(own)) report(path, 'notObject');
    const defaults = defaultsOf(fields);
    return [
      occasion.id,
      {
        ...defaults,
        ...readFields(fields, rest, path, defaults, report),
        // A bad override is dropped, so the shared style applies.
        style: readFields(STYLE_FIELDS, style, `${path}.style`, {}, report),
        notice: { ...noticeDefaults, ...readFields(NOTICE_FIELDS, notice, `${path}.notice`, noticeDefaults, report) },
      },
    ];
  });

  const config = {
    version: CONFIG_VERSION,
    mode,
    ...(fixedOccasion ? { fixedOccasion } : {}),
    style: { ...styleDefaults, ...readFields(STYLE_FIELDS, raw.style, 'style', styleDefaults, report) },
    visitorToggle: {
      ...toggleDefaults,
      ...readFields(TOGGLE_FIELDS, raw.visitorToggle, 'visitorToggle', toggleDefaults, report),
    },
    banner: { ...bannerDefaults, ...readFields(BANNER_FIELDS, raw.banner, 'banner', bannerDefaults, report) },
    occasions: Object.fromEntries(settings),
  } as SiteConfig;
  return { config, issues };
}

export const defaultConfig = (): SiteConfig => readConfig({ version: CONFIG_VERSION }).config;

/** The style of one occasion: its own values first, then the shared ones. */
export const styleFor = (config: SiteConfig, occasionId: string): Style => ({
  ...config.style,
  ...config.occasions[occasionId]?.style,
});

export function describeIssue({ path, code, used }: ConfigIssue): string {
  const using = used === undefined ? '' : `, using ${JSON.stringify(used)}`;
  switch (code) {
    case 'notObject':
      return path ? `"${path}" must be an object` : 'the config must be a JSON object, using the defaults';
    case 'unknownField':
      return `"${path}" is not a known field, ignored`;
    case 'wrongValue':
      return `"${path}" has a value that is not allowed${using}`;
    case 'outOfRange':
      return `"${path}" is out of range${using}`;
    case 'missingVersion':
      return `"version" is missing${using}`;
    case 'newerVersion':
      return 'the config is newer than this package, please upgrade the package';
    case 'missingOccasion':
      return 'mode "fixed" needs a valid "fixedOccasion", using mode "auto"';
  }
}
