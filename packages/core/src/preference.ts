const KEY = 'seasonal-site-effects:off';
const CLOSED_KEY = 'seasonal-site-effects:closed-notice';

/** Stored on the visitor's device: whether they turned the decoration off. */
export function isTurnedOff(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function saveTurnedOff(off: boolean): void {
  try {
    if (off) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {
    // Storage is blocked: the choice lasts until the page is reloaded.
  }
}

/** Stored until the tab is closed: the notice the visitor closed. A different notice shows again. */
export function isNoticeClosed(text: string): boolean {
  try {
    return sessionStorage.getItem(CLOSED_KEY) === text;
  } catch {
    return false;
  }
}

export function saveNoticeClosed(text: string): void {
  try {
    sessionStorage.setItem(CLOSED_KEY, text);
  } catch {
    // Storage is blocked: the notice stays closed until the page is reloaded.
  }
}
