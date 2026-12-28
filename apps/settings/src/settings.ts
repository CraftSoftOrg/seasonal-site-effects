import {
  BANNER_COLOR,
  BANNER_FIELDS,
  NOTICE_FIELDS,
  OCCASIONS,
  defaultConfig,
  noticeInk,
  readConfig,
  styleFor,
  type ConfigIssue,
  type Mode,
  type SiteConfig,
  type Style,
} from '../../../packages/core/src/settings.js';
import { isLanguage, type Language } from './i18n.js';

const DRAFT_KEY = 'seasonal-site-effects:draft';

const isDefault = (fields: Record<string, { default: unknown }>, values: Record<string, unknown>): boolean =>
  Object.entries(fields).every(([key, field]) => values[key] === field.default);

/** The text for decor.config.json. It lists every value except an empty banner and empty notices, so opening it again gives the same settings. */
export function toText(config: SiteConfig): string {
  const { mode, fixedOccasion, occasions, ...rest } = config;
  const ordered = {
    version: rest.version,
    mode,
    ...(mode === 'fixed' ? { fixedOccasion } : {}),
    style: rest.style,
    visitorToggle: rest.visitorToggle,
    ...(isDefault(BANNER_FIELDS, rest.banner) ? {} : { banner: rest.banner }),
    occasions: Object.fromEntries(
      Object.entries(occasions).map(([id, { style, notice, ...settings }]) => [
        id,
        {
          ...settings,
          ...(Object.keys(style).length ? { style } : {}),
          ...(isDefault(NOTICE_FIELDS, notice) ? {} : { notice }),
        },
      ]),
    ),
  };
  return `${JSON.stringify(ordered, null, 2)}\n`;
}

export type Opened = { config: SiteConfig } | { problem: 'notJson' } | { problem: 'issues'; issues: ConfigIssue[] };

/** Reads a pasted config. Anything wrong is reported instead of being fixed silently. */
export function openText(text: string): Opened {
  let input: unknown;
  try {
    input = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    return { problem: 'notJson' };
  }
  const { config, issues } = readConfig(input);
  return issues.length ? { problem: 'issues', issues } : { config };
}

export type Warning = 'opacity' | 'density';

/** Settings that make text hard to read, looking at the shared style and at every occasion. */
export function readingWarnings(config: SiteConfig): Warning[] {
  const styles: Style[] = [config.style, ...OCCASIONS.map(({ id }) => styleFor(config, id))];
  const warnings: Warning[] = [];
  if (styles.some(({ opacity }) => opacity > 80)) warnings.push('opacity');
  if (styles.some(({ motion, area, density }) => motion && area === 'full' && density === 'high')) warnings.push('density');
  return warnings;
}

/** Which banner: the one for any time, or the one of an occasion. */
export type BannerId = 'always' | (string & {});

/** The banners that may be hard to read, leaving out those that are over. `today` is YYYY-MM-DD. */
export function faintBanners(config: SiteConfig, today: string): BannerId[] {
  const all = [
    { id: 'always', color: BANNER_COLOR, banner: config.banner },
    ...OCCASIONS.map(({ id, color }) => ({ id, color, banner: config.occasions[id]!.notice })),
  ];
  return all
    .filter(({ color, banner }) => {
      if (banner.text === '' || (banner.until !== '' && banner.until < today)) return false;
      return noticeInk(banner.color || color, banner.opacity).contrast < 4.5;
    })
    .map(({ id }) => id);
}

/** Whether the website ever shows an occasion with these settings. */
export function occasionShows({ mode, fixedOccasion, occasions }: SiteConfig, id: string): boolean {
  return mode === 'auto' ? occasions[id]!.enabled : mode === 'fixed' && fixedOccasion === id;
}

export interface BannerNote {
  key: `banner.${'expired' | 'reversed' | 'starts' | 'replaced' | 'hidden' | 'fallback' | 'instead' | 'expiresFirst'}` | `banner.notShowing.${Mode}`;
  date?: string;
  occasions?: string[];
}

/**
 * When the website shows a banner, if that is not simply now.
 * `startOf` gives the first day of the next time an occasion shows. Days are written as YYYY-MM-DD.
 */
export function bannerNotes(config: SiteConfig, id: BannerId, today: string, startOf: (id: string) => string | undefined): BannerNote[] {
  const over = (until: string): boolean => until !== '' && until < today;
  const { banner, occasions, mode } = config;
  /** Today, or the day an occasion starts when that is later. */
  const dayOf = (occasion: string): string => {
    const start = mode === 'auto' ? startOf(occasion) : undefined;
    return start && start > today ? start : today;
  };
  if (id === 'always') {
    if (!banner.text) return [];
    if (over(banner.until)) return [{ key: 'banner.expired', date: banner.until }];
    if (banner.until && banner.from > banner.until) return [{ key: 'banner.reversed' }];
    const own = OCCASIONS.map((occasion) => occasion.id).filter((other) => {
      const { notice } = occasions[other]!;
      return notice.text !== '' && (notice.until === '' || notice.until >= dayOf(other)) && occasionShows(config, other);
    });
    if (own.length && mode === 'fixed') return [{ key: 'banner.hidden', occasions: own }];
    return [
      ...(banner.from > today ? [{ key: 'banner.starts' as const, date: banner.from }] : []),
      ...(own.length ? [{ key: 'banner.replaced' as const, occasions: own }] : []),
    ];
  }

  const { notice } = occasions[id]!;
  const names = { occasions: [id] };
  const shows = occasionShows(config, id);
  const day = dayOf(id);
  const generalThen = shows && banner.text !== '' && banner.from <= day && (banner.until === '' || (banner.until >= day && banner.from <= banner.until));
  const list: BannerNote[] = [];
  if (notice.text && over(notice.until)) {
    list.push({ key: 'banner.expired', date: notice.until });
    if (generalThen) list.push({ key: 'banner.instead', ...names });
  } else if (notice.text && shows && notice.until && notice.until < day) list.push({ key: 'banner.expiresFirst', date: notice.until, ...names });
  else if (!notice.text && generalThen) list.push({ key: 'banner.fallback', ...names });
  if (!shows) list.push({ key: `banner.notShowing.${mode}`, ...names });
  return list;
}

export interface Draft {
  config: SiteConfig;
  language: Language;
}

export function loadDraft(): Draft {
  const language: Language = navigator.language.toLowerCase().startsWith('vi') ? 'vi' : 'en';
  try {
    const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null') as Partial<Draft> | null;
    if (saved) {
      return { config: readConfig(saved.config).config, language: isLanguage(saved.language) ? saved.language : language };
    }
  } catch {
    // No storage or a damaged draft: start from the defaults.
  }
  return { config: defaultConfig(), language };
}

export function saveDraft(draft: Draft): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // The page still works; the draft is just not remembered.
  }
}
