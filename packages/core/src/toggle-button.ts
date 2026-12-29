import type { VisitorToggle } from './config.js';
import locales from './locales.json' with { type: 'json' };

const SVG = 'http://www.w3.org/2000/svg';
const STAR = 'M12 3.5l2 6 6 2.5-6 2.5-2 6-2-6-6-2.5 6-2.5z';
const STRIKE = 'M4.5 4.5l15 15';

function path(d: string): SVGPathElement {
  const element = document.createElementNS(SVG, 'path');
  element.setAttribute('d', d);
  return element;
}

export function createToggleButton(onClick: () => void) {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = 'toggle';
  const icon = document.createElementNS(SVG, 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  const strike = path(STRIKE);
  icon.append(path(STAR), strike);
  element.append(icon);
  element.addEventListener('click', onClick);

  return {
    element,
    update(off: boolean, corner: VisitorToggle['corner']): void {
      const texts = document.documentElement.lang.toLowerCase().startsWith('vi') ? locales.vi : locales.en;
      const label = off ? texts.turnOn : texts.turnOff;
      element.setAttribute('aria-label', label);
      element.title = label;
      element.dataset.corner = corner;
      strike.style.display = off ? '' : 'none';
    },
  };
}
