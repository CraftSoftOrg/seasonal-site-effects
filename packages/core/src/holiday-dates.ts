import table from './holiday-dates.json' with { type: 'json' };

export type LunarHoliday = 'tet' | 'midAutumn';

const dates: Record<string, Record<LunarHoliday, string>> = table;

/**
 * Solar date (YYYY-MM-DD) of a lunar holiday in the Vietnamese calendar, or null when the year is not in the table.
 * Browser calendars follow Chinese time (UTC+8) and can be a day off, so the dates are bundled.
 */
export function getHolidayDate(holiday: LunarHoliday, year: number): string | null {
  return dates[String(year)]?.[holiday] ?? null;
}
