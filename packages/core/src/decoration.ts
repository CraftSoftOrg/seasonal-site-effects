import type { Style, VisitorToggle } from './config.js';
import type { FramePiece, Occasion } from './occasions/index.js';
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
.piece { position: absolute; background-repeat: no-repeat; background-size: 100% 100%; }
button {
  position: absolute; box-sizing: border-box; width: 36px; height: 36px; margin: 0; padding: 7px;
  pointer-events: auto; cursor: pointer; border: 1px solid #0003; border-radius: 50%;
  background: #fffd; color: #333; opacity: .75;
}
button:hover, button:focus-visible { opacity: 1; }
button:focus-visible { outline: 3px solid #1a5fd0; outline-offset: 2px; }
button svg { display: block; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
[data-corner^=top] { top: 12px; }
[data-corner^=bottom] { bottom: 12px; }
[data-corner$=left] { left: 12px; }
[data-corner$=right] { right: 12px; }
@media print { :host { display: none !important; } }
`;

export interface DecorationOptions {
  occasion: Occasion;
  style: Style;
  toggle: VisitorToggle;
  zIndex?: number;
  /** The visitor turned it off before. */
  off?: boolean;
  onToggle?: (off: boolean) => void;
  warn?: (message: string) => void;
}

type Loaded<T> = 'idle' | 'loading' | 'failed' | { art: T };
const ready = <T>(state: Loaded<T>): T | null => (typeof state === 'object' ? state.art : null);

function frameElement({ side, svg, width, height, align }: FramePiece, scale: number): HTMLElement {
  const element = document.createElement('div');
  element.className = 'piece';
  const { style } = element;
  const horizontal = side === 'top' || side === 'bottom';
  const [w, h] = [`${width * scale}px`, `${height * scale}px`];
  style.backgroundImage = `url("${svgUrl(svg)}")`;
  style[side] = '0';
  if (align === 'repeat') {
    style[horizontal ? 'left' : 'top'] = '0';
    style[horizontal ? 'right' : 'bottom'] = '0';
    style[horizontal ? 'height' : 'width'] = horizontal ? h : w;
    style.backgroundRepeat = horizontal ? 'round no-repeat' : 'no-repeat round';
    style.backgroundSize = `${w} ${h}`;
  } else {
    style[horizontal ? (align === 'start' ? 'left' : 'right') : align === 'start' ? 'top' : 'bottom'] = '0';
    style.width = w;
    style.height = h;
  }
  element.dataset.side = side;
  return element;
}

/** Everything drawn on top of a page for one occasion: particles, frame and the visitor's button. */
export class Decoration {
  private readonly host = document.createElement('div');
  private readonly layer = document.createElement('div');
  private readonly button = createToggleButton(() => this.toggleOff());
  private readonly narrow = matchMedia(NARROW);
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly occasion: Occasion;
  private style: Style;
  private toggle: VisitorToggle;
  private off: boolean;
  private particles: Loaded<ParticleField> = 'idle';
  private frame: Loaded<FramePiece[]> = 'idle';

  constructor(private readonly options: DecorationOptions) {
    this.occasion = options.occasion;
    this.style = options.style;
    this.toggle = options.toggle;
    this.off = options.off ?? false;

    this.host.dataset.seasonalDecor = this.occasion.id;
    this.host.style.setProperty('--seasonal-decor-z', String(options.zIndex ?? DEFAULT_Z_INDEX));
    this.layer.className = 'layer';
    this.layer.setAttribute('aria-hidden', 'true');
    const root = this.host.attachShadow({ mode: 'open' });
    // A constructed sheet also works on sites whose security policy forbids inline styles.
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(CSS);
    root.adoptedStyleSheets = [sheet];
    root.append(this.layer, this.button.element);

    this.narrow.addEventListener('change', this.render);
    this.calm.addEventListener('change', this.render);
    this.render();
    document.body.append(this.host);
  }

  update(style: Style, toggle: VisitorToggle): void {
    this.style = style;
    this.toggle = toggle;
    this.render();
  }

  destroy(): void {
    ready(this.particles)?.stop();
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
    const available = (wantsMotion || wantsFrame) && (style.showOnMobile || !this.narrow.matches);
    const shown = available && !this.off;

    this.host.hidden = !available;
    this.button.element.hidden = !this.toggle.visible;
    this.button.element.style.display = this.toggle.visible ? '' : 'none';
    this.button.update(this.off, this.toggle.corner);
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

    for (const piece of this.layer.querySelectorAll('.piece')) piece.remove();
    if (shown && wantsFrame) {
      const scale = this.narrow.matches ? NARROW_FRAME_SCALE : 1;
      const pieces = (ready(this.frame) ?? []).filter(({ side }) => style.frameSides.includes(side));
      this.layer.append(...pieces.map((piece) => frameElement(piece, scale)));
    }
  };

  private async loadParticles(): Promise<void> {
    this.particles = 'loading';
    try {
      const { default: art } = await this.occasion.loadParticles();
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
      this.frame = { art: (await this.occasion.loadFrame()).default };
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
