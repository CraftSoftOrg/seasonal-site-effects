const KEY = 'seasonal-site-effects:off';

/** The only thing stored on the visitor's device: whether they turned the decoration off. */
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
