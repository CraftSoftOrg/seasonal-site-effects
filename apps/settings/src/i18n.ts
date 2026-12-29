import en from './en.json' with { type: 'json' };
import vi from './vi.json' with { type: 'json' };

export const LANGUAGES = { vi: 'Tiếng Việt', en: 'English' } as const;
export type Language = keyof typeof LANGUAGES;
export type TextKey = keyof typeof vi;
export type Translate = (key: TextKey, values?: Record<string, string>) => string;

const TEXTS: Record<Language, Record<TextKey, string>> = { vi, en };

export const isLanguage = (value: unknown): value is Language => value === 'vi' || value === 'en';

export const translator =
  (language: Language): Translate =>
  (key, values = {}) =>
    TEXTS[language][key].replace(/\{(\w+)\}/g, (match, name: string) => values[name] ?? match);

/** YYYY-MM-DD to the usual way of writing a date. */
export function formatDate(isoDate: string, language: Language): string {
  const [year, month, day] = isoDate.split('-');
  if (language === 'vi') return `${day}/${month}/${year}`;
  return new Date(`${isoDate}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
