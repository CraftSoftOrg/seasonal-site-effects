import { BLOOM_STEPS, ReadingProgress, bloomPicture } from './bloom.js';
import type { Style, VisitorToggle } from './config.js';
import type { FramePiece, Occasion } from './occasions/index.js';
import { NoticeBar, type NoticeSettings } from './notice.js';
import { ParticleField, loadSprites, svgUrl } from './particles.js';
import { NARROW_WIDTH } from './placement.js';
import { createToggleButton } from './toggle-button.js';

export const DEFAULT_Z_INDEX = 1000;
const NARROW = `(max-width: ${NARROW_WIDTH - 0.02}px)`;
const NARROW_FRAME_SCALE = 0.45;
// The host element sits in the website's own page, where rules like `div:empty { display: none }` reach it.
// Important rules on :host win over those.
const CSS = `
:host {
  all: initial !important; display: block !important; position: fixed !important; inset: 0 !important;
  z-index: var(--seasonal-decor-z) !important; pointer-events: none !important;
}
:host([hidden]) { display: none !important; }
.layer, canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.layer { overflow: hidden; }
.piece { position: absolute; }
.piece div { position: absolute; inset: 0; background-size: var(--size); background-repeat: var(--repeat); }
button { box-sizing: border-box; margin: 0; pointer-events: auto; cursor: pointer; }
.toggle {
  position: absolute; width: 36px; height: 36px; padding: 7px; border: 1px solid #0003; border-radius: 50%;
  background: #fffd; color: #333; opacity: .75;
}
.toggle:hover, .toggle:focus-visible { opacity: 1; }
button:focus-visible { outline: 3px solid #1a5fd0; outline-offset: 2px; }
.toggle svg { display: block; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
[data-corner^=top] { top: 12px; }
[data-corner^=bottom] { bottom: 12px; }
[data-corner$=left] { left: 12px; }
[data-corner$=right] { right: 12px; }
/* The sides stay free for the button in the corner. */
.notice {
  position: absolute; left: 50%; transform: translateX(-50%); box-sizing: border-box; display: flex; align-items: center; gap: 8px;
  width: max-content; max-width: min(620px, calc(100% - 112px)); padding: 6px 6px 6px 16px;
  pointer-events: auto; border-radius: 12px; box-shadow: 0 0 0 1px #fff9, 0 4px 16px #0004;
  font: 15px/1.4 system-ui, sans-serif;
}
.notice[data-size=small] { font-size: 13px; }
.notice[data-size=large] { font-size: 18px; }
.notice[hidden] { display: none; }
.notice[data-position^=top] { top: 12px; }
.notice[data-position^=bottom] { bottom: 12px; }
@media not all and ${NARROW} {
  .notice[data-position$=left] { left: 12px; transform: none; }
  .notice[data-position$=right] { left: auto; right: 12px; transform: none; }
  /* Next to the button when both are in the same corner. */
  .notice[data-beside][data-position$=left] { left: 58px; }
  .notice[data-beside][data-position$=right] { right: 58px; }
}
.notice p { margin: 0; overflow-wrap: anywhere; }
.notice b { margin-left: 8px; white-space: nowrap; }
.notice button {
  flex: none; width: 32px; height: 32px; padding: 0; border: 0; border-radius: 50%;
  font: 22px/1 system-ui, sans-serif; color: inherit; background: none; text-shadow: inherit;
}
.notice button:hover { background: #8886; }
.notice button:focus-visible { outline-color: currentColor; outline-offset: -3px; box-shadow: inset 0 0 0 5px var(--halo); }
@media print { :host { display: none !important; } }
`;

export interface DecorationOptions {
  /** Null for a banner without a decoration. */
  occasion: Occasion | null;
  style: Style;
  toggle: VisitorToggle;
  zIndex?: number;
  /** The visitor turned it off before. */
  off?: boolean;
  onToggle?: (off: boolean) => void;
  /** Most important first; only one shows at a time. */
  notices?: NoticeSettings[];
  /** The visitor closed these words before. */
  isNoticeClosed?: (text: string) => boolean;
  onNoticeClose?: (text: string) => void;
  warn?: (message: string) => void;
}

type Loaded<T> = 'idle' | 'loading' | 'failed' | { art: T };
const ready = <T>(state: Loaded<T>): T | null => (typeof state === 'object' ? state.art : null);

function frameElement({ side, width, height, align }: FramePiece, scale: number): HTMLElement {
  const element = document.createElement('div');
  element.className = 'piece';
  const { style } = element;
  const horizontal = side === 'top' || side === 'bottom';
  const [w, h] = [`${width * scale}px`, `${height * scale}px`];
  style[side] = '0';
  if (align === 'repeat') {
    style[horizontal ? 'left' : 'top'] = '0';
    style[horizontal ? 'right' : 'bottom'] = '0';
    style[horizontal ? 'height' : 'width'] = horizontal ? h : w;
    style.setProperty('--repeat', horizontal ? 'round no-repeat' : 'no-repeat round');
    style.setProperty('--size', `${w} ${h}`);
  } else {
    style[horizontal ? (align === 'start' ? 'left' : 'right') : align === 'start' ? 'top' : 'bottom'] = '0';
    style.width = w;
    style.height = h;
    style.setProperty('--repeat', 'no-repeat');
    style.setProperty('--size', '100% 100%');
  }
  element.dataset.side = side;
  return element;
}

const BLOOM_MS = 700;

/** Puts a picture in a frame piece. With `fade` it appears slowly on top of the one before, which then goes away. */
async function showPicture(element: HTMLElement, svg: string, fade: boolean): Promise<void> {
  const url = svgUrl(svg);
  const picture = document.createElement('div');
  picture.style.backgroundImage = `url("${url}")`;
  if (!fade) return element.replaceChildren(picture);
  // Hidden until it is decoded, so nothing flickers.
  picture.style.opacity = '0';
  element.append(picture);
  const image = new Image();
  image.src = url;
  await image.decode().catch(() => {});
  const { finished } = picture.animate({ opacity: [0, 1] }, { duration: BLOOM_MS, easing: 'ease-out' });
  picture.style.opacity = '';
  await finished.catch(() => {});
  while (picture.isConnected && picture.previousSibling) picture.previousSibling.remove();
}

/** Everything drawn on top of a page: the decoration of one occasion with the visitor's button, and the owner's notice. */
export class Decoration {
  private readonly host = document.createElement('div');
  private readonly layer = document.createElement('div');
  private readonly button = createToggleButton(() => this.toggleOff());
  private readonly narrow = matchMedia(NARROW);
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly occasion: Occasion | null;
  private style: Style;
  private toggle: VisitorToggle;
  private off: boolean;
  private particles: Loaded<ParticleField> = 'idle';
  private frame: Loaded<FramePiece[]> = 'idle';
  private readonly notice: NoticeBar;
  private reading: ReadingProgress | null = null;
  /** The pieces on the page now, for opening them further. */
  private pieces: { piece: FramePiece; element: HTMLElement }[] = [];

  constructor(private readonly options: DecorationOptions) {
    this.occasion = options.occasion;
    this.style = options.style;
    this.toggle = options.toggle;
    this.off = options.off ?? false;

    this.host.dataset.seasonalDecor = this.occasion?.id ?? '';
    this.host.style.setProperty('--seasonal-decor-z', String(options.zIndex ?? DEFAULT_Z_INDEX));
    this.layer.className = 'layer';
    this.layer.setAttribute('aria-hidden', 'true');
    const root = this.host.attachShadow({ mode: 'open' });
    // A constructed sheet also works on sites whose security policy forbids inline styles.
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(CSS);
    root.adoptedStyleSheets = [sheet];
    this.notice = new NoticeBar(
      options.isNoticeClosed ?? (() => false),
      (text, byKeyboard) => {
        options.onNoticeClose?.(text);
        if (byKeyboard) this.button.element.focus({ preventScroll: true });
      },
      () => this.render(),
    );
    this.notice.update(options.notices ?? []);
    root.append(this.layer, this.notice.element, this.button.element);

    this.narrow.addEventListener('change', this.render);
    this.calm.addEventListener('change', this.render);
    this.render();
    document.body.append(this.host);
  }

  update(style: Style, toggle: VisitorToggle, notices: NoticeSettings[] = []): void {
    this.style = style;
    this.toggle = toggle;
    this.notice.update(notices);
    this.render();
  }

  destroy(): void {
    ready(this.particles)?.stop();
    this.reading?.stop();
    this.notice.stop();
    this.narrow.removeEventListener('change', this.render);
    this.calm.removeEventListener('change', this.render);
    this.host.remove();
  }

  private toggleOff(): void {
    this.off = !this.off;
    this.options.onToggle?.(this.off);
    this.render();
  }

  private readonly render = () => {
    const { style } = this;
    const wantsMotion = style.motion && !this.calm.matches && this.particles !== 'failed';
    const wantsFrame = style.frame && style.frameSides.length > 0 && this.frame !== 'failed';
    const available = this.occasion !== null && (wantsMotion || wantsFrame) && (style.showOnMobile || !this.narrow.matches);
    const shown = available && !this.off;

    // A notice stays when there is no decoration, and then there is nothing to turn off.
    const hasButton = available && this.toggle.visible;
    this.host.hidden = !available && !this.notice.visible;
    this.button.element.hidden = !hasButton;
    this.button.element.style.display = hasButton ? '' : 'none';
    this.button.update(this.off, this.toggle.corner);
    this.notice.element.toggleAttribute('data-beside', hasButton && this.toggle.corner === this.notice.element.dataset.position);
    this.layer.style.opacity = String(style.opacity / 100);

    // Pictures are only downloaded once they are going to be seen.
    if (shown && wantsMotion && this.particles === 'idle') void this.loadParticles();
    if (shown && wantsFrame && this.frame === 'idle') void this.loadFrame();

    const field = ready(this.particles);
    if (shown && wantsMotion && field) {
      field.setStyle(style);
      this.layer.prepend(field.canvas);
      field.start();
    } else if (field) {
      field.stop();
      field.canvas.remove();
    }

    // Kept while the decoration is off, so what was open is still open when it comes back.
    if (style.bloom && this.occasion) this.reading ??= new ReadingProgress(this.openFurther);
    else if (this.reading) {
      this.reading.stop();
      this.reading = null;
    }

    for (const { element } of this.pieces) element.remove();
    this.pieces = [];
    if (shown && wantsFrame) {
      const scale = this.narrow.matches ? NARROW_FRAME_SCALE : 1;
      this.pieces = (ready(this.frame) ?? [])
        .filter(({ side }) => style.frameSides.includes(side))
        .map((piece) => ({ piece, element: frameElement(piece, scale) }));
      this.showPieces(false);
      this.layer.append(...this.pieces.map(({ element }) => element));
    }
  };

  private showPieces(fade: boolean): void {
    const step = this.calm.matches ? BLOOM_STEPS : (this.reading?.step ?? BLOOM_STEPS);
    this.layer.dataset.bloom = String(step);
    for (const { piece, element } of this.pieces) void showPicture(element, bloomPicture(piece.svg, step), fade);
  }

  private readonly openFurther = () => {
    if (!this.calm.matches) this.showPieces(true);
  };

  private async loadParticles(): Promise<void> {
    this.particles = 'loading';
    try {
      const { default: art } = await this.occasion!.loadParticles();
      this.particles = { art: new ParticleField(art, await loadSprites(art), this.style) };
    } catch (error) {
      this.fail('moving pictures', error);
      this.particles = 'failed';
    }
    if (this.host.isConnected) this.render();
  }

  private async loadFrame(): Promise<void> {
    this.frame = 'loading';
    try {
      this.frame = { art: (await this.occasion!.loadFrame()).default };
    } catch (error) {
      this.fail('frame pictures', error);
      this.frame = 'failed';
    }
    if (this.host.isConnected) this.render();
  }

  private fail(what: string, error: unknown): void {
    this.options.warn?.(`could not load the ${what}: ${error instanceof Error ? error.message : String(error)}`);
  }
}
