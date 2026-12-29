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

/** Stored until the tab is closed: the words of every notice the visitor closed. A different notice shows again. */
function closedNotices(): string[] {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(CLOSED_KEY) ?? '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export const isNoticeClosed = (text: string): boolean => closedNotices().includes(text);

export function saveNoticeClosed(text: string): void {
  try {
    sessionStorage.setItem(CLOSED_KEY, JSON.stringify([...new Set([...closedNotices(), text])]));
  } catch {
    // Storage is blocked: the notice stays closed until the page is reloaded.
  }
}
