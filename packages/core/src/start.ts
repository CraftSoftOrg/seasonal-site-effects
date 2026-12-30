import { findOccasion } from './calendar.js';
import { CONFIG_VERSION, describeIssue, readConfig, styleFor, type SiteConfig } from './config.js';
import { Decoration } from './decoration.js';
import { mayShow, noticesFor } from './notice.js';
import { OCCASIONS, type Occasion } from './occasions/index.js';
import { isNoticeClosed, isTurnedOff, saveNoticeClosed, saveTurnedOff } from './preference.js';

export const DEFAULT_CONFIG_URL = '/decor.config.json';
export const PREVIEW_PARAMETER = 'decor-preview';
const FETCH_TIMEOUT_MS = 8000;
const LOAD_TIMEOUT_MS = 5000;
const RUNNING = Symbol.for('seasonal-site-effects');

export interface StartOptions {
  /** Address of the config file, on the same origin as the page. Default: `/decor.config.json`. */
  configUrl?: string;
  /** Stacking order of the decoration. Default: 1000. */
  zIndex?: number;
}

const warn = (message: string): void => console.warn(`[seasonal-site-effects] ${message}`);

/** Resolves once the page has loaded, or a few seconds after its HTML is ready when some resource hangs. */
function pageShown(): Promise<void> {
  return new Promise((resolve) => {
    if (document.readyState === 'complete') return resolve();
    addEventListener('load', () => resolve(), { once: true });
    const startTimer = () => setTimeout(resolve, LOAD_TIMEOUT_MS);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startTimer, { once: true });
    else startTimer();
  });
}

async function loadConfig(address: string): Promise<SiteConfig> {
  try {
    const url = new URL(address, document.baseURI);
    if (url.origin !== location.origin) throw new Error('it must be on the same origin as the page');
    // no-cache: always ask the server whether the file changed.
    const response = await fetch(url, { cache: 'no-cache', signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    if (!response.ok) throw new Error(`the server answered ${response.status}`);
    const { config, issues } = readConfig(await response.json());
    if (issues.length) warn(`problems in ${url.pathname}:\n- ${issues.map(describeIssue).join('\n- ')}`);
    return config;
  } catch (error) {
    warn(`could not read ${address}, using the defaults: ${error instanceof Error ? error.message : String(error)}`);
    return readConfig({ version: CONFIG_VERSION }).config;
  }
}

function chooseOccasion(config: SiteConfig): { occasion: Occasion | null; preview: boolean } {
  const requested = new URLSearchParams(location.search).get(PREVIEW_PARAMETER);
  if (requested !== null) {
    const occasion = OCCASIONS.find(({ id }) => id === requested);
    if (occasion) return { occasion, preview: true };
    warn(`"${PREVIEW_PARAMETER}" must be one of: ${OCCASIONS.map(({ id }) => id).join(', ')}`);
  }
  if (config.mode === 'off') return { occasion: null, preview: false };
  if (config.mode === 'fixed') {
    return { occasion: OCCASIONS.find(({ id }) => id === config.fixedOccasion) ?? null, preview: false };
  }
  return { occasion: findOccasion(config, new Date(), OCCASIONS, warn), preview: false };
}

/**
 * Shows the decoration of the current occasion and the owner's banner. Safe to call more than once and on a server, where it does nothing.
 * It never throws: problems are written to the console and the page stays as it was.
 */
export async function start(options: StartOptions = {}): Promise<void> {
  if (typeof document === 'undefined') return;
  const page = window as unknown as Record<symbol, boolean>;
  if (page[RUNNING]) return;
  page[RUNNING] = true;
  try {
    await pageShown();
    const config = await loadConfig(options.configUrl ?? DEFAULT_CONFIG_URL);
    const { occasion, preview } = chooseOccasion(config);
    const now = new Date();
    const notices = noticesFor(config, occasion, now);
    if (!occasion && !notices.some((notice) => mayShow(notice, now.getTime()))) return;
    new Decoration({
      occasion,
      style: occasion ? styleFor(config, occasion.id) : config.style,
      toggle: config.visitorToggle,
      zIndex: options.zIndex,
      // A preview must always show, and must not change what the visitor chose.
      off: !preview && isTurnedOff(),
      onToggle: preview ? undefined : saveTurnedOff,
      notices,
      isNoticeClosed: preview ? undefined : isNoticeClosed,
      onNoticeClose: preview ? undefined : saveNoticeClosed,
      warn,
    });
  } catch (error) {
    warn(`stopped: ${error instanceof Error ? error.message : String(error)}`);
  }
}
