import { nextMainDay } from './calendar.js';
import type { Notice, SiteConfig } from './config.js';
import locales from './locales.json' with { type: 'json' };
import type { Occasion } from './occasions/index.js';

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

export interface NoticeSettings extends Notice {
  /** The first day it shows, as YYYY-MM-DD, or empty for no limit. */
  from: string;
  /** The main day of the occasion that is showing, as YYYY-MM-DD. */
  mainDay: string | null;
}

/** The color of a banner that belongs to no occasion. */
export const BANNER_COLOR = '#24406b';

/** What can be shown, most important first: the notice of the occasion, then the banner for any time. */
export function noticesFor(config: SiteConfig, occasion: Occasion | null, now: Date): NoticeSettings[] {
  const banner = { ...config.banner, color: config.banner.color || BANNER_COLOR, mainDay: null };
  if (!occasion) return [banner];
  const settings = config.occasions[occasion.id]!;
  const { notice } = settings;
  return [{ ...notice, from: '', color: notice.color || occasion.color, mainDay: nextMainDay(occasion, settings, now) }, banner];
}

const endOf = (until: string): number => (until ? midnight(until, 1) : Infinity);

/** False when there is nothing to say now or later. */
export const mayShow = ({ text, from, until }: NoticeSettings, now: number): boolean =>
  text !== '' && now < endOf(until) && (from === '' || until === '' || from <= until);

/** What a notice says at a moment, or null when there is nothing to say on that day. */
export function noticeContent({ text, from, until, countdown, mainDay }: NoticeSettings, now: number): NoticeContent | null {
  const end = endOf(until);
  if (!text || now >= end || (from && now < midnight(from))) return null;
  const target = countdown === 'until' ? end : countdown === 'mainDay' && mainDay ? midnight(mainDay) : Infinity;
  const left = target - now;
  if (left <= 0 || left === Infinity) return { text };
  const [unit, length] = left >= DAY ? (['day', DAY] as const) : left >= HOUR ? (['hour', HOUR] as const) : (['minute', MINUTE] as const);
  return { text, left: { unit, count: Math.ceil(left / length) } };
}

type Rgb = [number, number, number];
const rgb = (color: string): Rgb => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16)) as Rgb;

function luminance(color: Rgb): number {
  const [r, g, b] = color.map((value) => {
    const share = value / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

/**
 * White or black words, whichever is easier to read on a background, and how much they stand out (WCAG contrast).
 * A see-through background is judged on a white and on a black page, and the worst of the two counts.
 */
export function noticeInk(color: string, opacity: number): { ink: '#fff' | '#000'; contrast: number } {
  const backs = [255, 0].map((page) => luminance(rgb(color).map((value) => page + (value - page) * (opacity / 100)) as Rgb));
  const white = Math.min(...backs.map((back) => 1.05 / (back + 0.05)));
  const black = Math.min(...backs.map((back) => (back + 0.05) / 0.05));
  return white >= black ? { ink: '#fff', contrast: white } : { ink: '#000', contrast: black };
}

/** The owner's message. It is information, so it does not depend on whether decorations are turned on. */
export class NoticeBar {
  readonly element = document.createElement('aside');
  private readonly message = document.createElement('span');
  private readonly left = document.createElement('b');
  private readonly close = document.createElement('button');
  private timer = 0;
  private notices: NoticeSettings[] = [];
  private shown: NoticeSettings | null = null;
  /** The words of what the visitor closed on this page. */
  private readonly closed = new Set<string>();

  constructor(
    /** The visitor closed these words on an earlier page. */
    private readonly wasClosed: (text: string) => boolean,
    /** `byKeyboard`: the focus has to go somewhere else. */
    private readonly onClose: (text: string, byKeyboard: boolean) => void,
    /** Called when the bar appears, disappears or changes by itself. */
    private readonly onChange: () => void,
  ) {
    const line = document.createElement('p');
    line.append(this.message, ' ', this.left);
    this.close.type = 'button';
    this.close.textContent = '×';
    this.close.addEventListener('click', ({ detail }) => {
      const { text } = this.shown!;
      this.closed.add(text);
      this.refresh();
      this.onChange();
      this.onClose(text, detail === 0);
    });
    this.element.className = 'notice';
    this.element.hidden = true;
    this.element.append(line, this.close);
  }

  get visible(): boolean {
    return !this.element.hidden;
  }

  /** The first one that has something to say is shown. */
  update(notices: NoticeSettings[]): void {
    this.notices = notices;
    this.refresh();
  }

  stop(): void {
    clearInterval(this.timer);
    this.timer = 0;
  }

  private refresh(): void {
    const now = Date.now();
    this.stop();
    if (this.notices.some((notice) => mayShow(notice, now) && (notice.from || notice.until || notice.countdown !== 'none'))) {
      this.timer = window.setInterval(() => {
        const before = this.shown;
        this.refresh();
        if (this.shown !== before) this.onChange();
      }, REFRESH_MS);
    }

    const current = this.notices.find((notice) => noticeContent(notice, now));
    // One that was closed does not make room for the next one: the visitor asked for less.
    this.shown = current && !this.closed.has(current.text) && !this.wasClosed(current.text) ? current : null;
    this.element.hidden = !this.shown;
    if (this.shown) this.show(this.shown, noticeContent(this.shown, now)!);
  }

  private show({ position, textSize, opacity, color }: NoticeSettings, { text, left }: NoticeContent): void {
    const { ink } = noticeInk(color, opacity);
    Object.assign(this.element.dataset, { position, size: textSize });
    const { style } = this.element;
    style.backgroundColor = `rgb(${rgb(color).join(' ')} / ${opacity}%)`;
    style.color = ink;
    // Keeps the words readable on whatever shows through.
    const halo = opacity === 100 ? 'transparent' : ink === '#fff' ? '#000' : '#fff';
    style.setProperty('--halo', halo);
    style.textShadow = opacity < 100 ? Array(3).fill(`0 0 3px ${halo}`).join() : '';

    const texts = document.documentElement.lang.toLowerCase().startsWith('vi') ? locales.vi : locales.en;
    this.element.setAttribute('aria-label', texts.notice);
    this.close.setAttribute('aria-label', texts.closeNotice);
    this.close.title = texts.closeNotice;
    // Always as text, never as HTML: the words come from a file.
    this.message.textContent = text;
    this.left.textContent = left ? texts[left.unit][left.count === 1 ? 0 : 1]!.replace('{n}', String(left.count)) : '';
  }
}
