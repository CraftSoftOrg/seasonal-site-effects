import type { SiteConfig } from '../../../packages/core/src/settings.js';
import type { Language } from './i18n.js';

export type Background = 'light' | 'dark' | 'image';

/** Sent from the settings page to the preview frame. */
export interface PreviewMessage {
  config: SiteConfig;
  /** What the website would show now, or null for nothing. */
  occasion: string | null;
  /** The banner for any time is being edited: show it now, whatever its first day or the notice of the occasion. */
  editingBanner: boolean;
  background: Background;
  image: string | null;
  language: Language;
}
