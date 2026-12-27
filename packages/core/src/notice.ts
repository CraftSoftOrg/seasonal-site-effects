import type { Notice } from './config.js';
import locales from './locales.json' with { type: 'json' };

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** Often enough for a countdown in minutes. */
const REFRESH_MS = 20_000;

/** Midnight at the start of a day on the visitor's clock. `later` counts whole days after it. */
function midnight(isoDate: string, later = 0): number {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year!, month! - 1, day! + later).getTime();
}

export interface NoticeContent {
  text: string;
  /** Time left, rounded up. */
  left?: { unit: 'day' | 'hour' | 'minute'; count: number };
}

/** What a notice says at a moment, or null when there is nothing to say or its last day is over. */
export function noticeContent({ text, until, countdown }: Notice, mainDay: string | null, now: number): NoticeContent | null {
  const end = until ? midnight(until, 1) : Infinity;
  if (!text || now >= end) return null;
  const target = countdown === 'until' ? end : countdown === 'mainDay' && mainDay ? midnight(mainDay) : Infinity;
  const left = target - now;
  if (left <= 0 || left === Infinity) return { text };
  const [unit, length] = left >= DAY ? (['day', DAY] as const) : left >= HOUR ? (['hour', HOUR] as const) : (['minute', MINUTE] as const);
  return { text, left: { unit, count: Math.ceil(left / length) } };
}

export interface NoticeSettings extends Notice {
  /** The main day of the occasion that is showing, as YYYY-MM-DD. */
  mainDay: string | null;
}

/** The owner's message. It is information, so it does not depend on whether decorations are turned on. */
export class NoticeBar {
  readonly element = document.createElement('aside');
  private readonly message = document.createElement('span');
  private readonly left = document.createElement('b');
  private readonly close = document.createElement('button');
  private timer = 0;
  private settings: NoticeSettings | null = null;

  constructor(
    color: string,
    private closed: boolean,
    /** `byKeyboard`: the focus has to go somewhere else. */
    private readonly onClose: (byKeyboard: boolean) => void,
    /** Called when the bar appears or disappears by itself. */
    private readonly onChange: () => void,
  ) {
    const line = document.createElement('p');
    line.append(this.message, ' ', this.left);
    this.close.type = 'button';
    this.close.textContent = '×';
    this.close.addEventListener('click', ({ detail }) => {
      this.closed = true;
      this.refresh();
      this.onChange();
      this.onClose(detail === 0);
    });
    this.element.className = 'notice';
    this.element.style.setProperty('--color', color);
    this.element.append(line, this.close);
  }

  get visible(): boolean {
    return !this.element.hidden;
  }

  update(settings: NoticeSettings): void {
    this.settings = settings;
    this.element.dataset.position = settings.position;
    this.refresh();
  }

  stop(): void {
    clearInterval(this.timer);
    this.timer = 0;
  }

  private refresh(): void {
    const { settings } = this;
    const content = settings && !this.closed ? noticeContent(settings, settings.mainDay, Date.now()) : null;
    this.element.hidden = !content;
    this.stop();
    if (!content) return;

    const texts = document.documentElement.lang.toLowerCase().startsWith('vi') ? locales.vi : locales.en;
    this.element.setAttribute('aria-label', texts.notice);
    this.close.setAttribute('aria-label', texts.closeNotice);
    this.close.title = texts.closeNotice;
    // Always as text, never as HTML: the words come from a file.
    this.message.textContent = content.text;
    const { left } = content;
    this.left.textContent = left ? texts[left.unit][left.count === 1 ? 0 : 1]!.replace('{n}', String(left.count)) : '';
    if (settings!.until || left) {
      this.timer = window.setInterval(() => {
        this.refresh();
        if (!this.visible) this.onChange();
      }, REFRESH_MS);
    }
  }
}
