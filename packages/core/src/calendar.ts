import type { OccasionSettings, SiteConfig } from './config.js';
import { OCCASIONS, type Occasion } from './occasions/index.js';

const DAY_MS = 86_400_000;

/** Days since 1970-01-01, so windows can cross a month or a year without special cases. */
const dayNumber = (isoDate: string): number => Date.parse(`${isoDate}T00:00:00Z`) / DAY_MS;
const today = (date: Date): number => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;
const isoDate = (day: number): string => new Date(day * DAY_MS).toISOString().slice(0, 10);

export interface Period {
  year: number;
  /** First and last day, both included, as YYYY-MM-DD. */
  start: string;
  end: string;
}

function periodDays(occasion: Occasion, year: number, { daysBefore, daysAfter }: OccasionSettings) {
  const date = occasion.date(year);
  if (!date) return null;
  const main = dayNumber(date);
  const last = occasion.lastDate ? dayNumber(occasion.lastDate(year)) : Infinity;
  return { start: main - daysBefore, end: Math.min(main + daysAfter, last) };
}

/**
 * The occasion to show on the visitor's date in automatic mode. When two overlap, a holiday wins over a season;
 * between two of a kind, the one that starts later wins.
 */
export function findOccasion(
  config: SiteConfig,
  now: Date,
  occasions: readonly Occasion[] = OCCASIONS,
  warn: (message: string) => void = () => {},
): Occasion | null {
  const day = today(now);
  const year = now.getFullYear();
  let found: { occasion: Occasion; start: number } | null = null;
  const isBetter = (occasion: Occasion, start: number): boolean => {
    if (!found) return true;
    if (occasion.kind !== found.occasion.kind) return occasion.kind === 'holiday';
    return start > found.start;
  };
  for (const occasion of occasions) {
    const settings = config.occasions[occasion.id];
    if (!settings?.enabled) continue;
    // Only the end of the table calls for an upgrade; the years before it are over.
    if (!occasion.date(year) && !occasion.date(year + 1)) warn(`no date for "${occasion.id}" in ${year}, please upgrade the package`);
    // Neighbouring years matter when a period crosses New Year.
    for (const candidate of [year - 1, year, year + 1]) {
      const period = periodDays(occasion, candidate, settings);
      if (period && day >= period.start && day <= period.end && isBetter(occasion, period.start)) {
        found = { occasion, start: period.start };
      }
    }
  }
  return found?.occasion ?? null;
}

/** The main day of the current or next period, for a countdown. */
export function nextMainDay(occasion: Occasion, settings: OccasionSettings, now: Date): string | null {
  const period = nextPeriod(occasion, settings, now);
  return period && occasion.date(period.year);
}

/** The current or next period of an occasion, or null when the table has no more dates. */
export function nextPeriod(occasion: Occasion, settings: OccasionSettings, now: Date): Period | null {
  const day = today(now);
  for (let year = now.getFullYear() - 1; year <= now.getFullYear() + 2; year += 1) {
    const period = periodDays(occasion, year, settings);
    if (period && period.end >= day) return { year, start: isoDate(period.start), end: isoDate(period.end) };
  }
  return null;
}
