import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/700.css';
import { Decoration, OCCASIONS, styleFor } from '../../../packages/core/src/settings.js';
import { h } from './dom.js';
import { translator, type Language } from './i18n.js';
import type { PreviewMessage } from './preview-message.js';
import './preview.css';

let decoration: Decoration | null = null;
let shownOccasion: string | null = null;
let shownPage = '';
let turnedOff = false;

function samplePage(language: Language): HTMLElement {
  const t = translator(language);
  const item = (name: string) => h('article', {}, h('div', { class: 'picture' }), h('h2', {}, name), h('p', {}, t('sample.text')));
  return h(
    'main',
    {},
    h('header', {}, h('strong', {}, t('sample.name')), h('span', {}, t('sample.nav'))),
    h('h1', {}, t('sample.title')),
    h('p', { class: 'lead' }, t('sample.lead')),
    h('button', { type: 'button' }, t('sample.button')),
    h('section', {}, item(t('sample.item1')), item(t('sample.item2')), item(t('sample.item3'))),
  );
}

function showPage({ background, image, language }: PreviewMessage): void {
  document.documentElement.lang = language;
  document.documentElement.dataset.background = background;
  const page = background === 'image' && image ? image : language;
  if (page === shownPage) return;
  shownPage = page;
  document.querySelector('main')?.remove();
  document.body.prepend(page === image ? h('main', { class: 'screenshot' }, h('img', { src: image, alt: '' })) : samplePage(language));
}

function showDecoration({ config, occasion }: PreviewMessage): void {
  // Trying the visitor button must not leave later changes invisible.
  if (occasion !== shownOccasion || turnedOff) {
    turnedOff = false;
    decoration?.destroy();
    decoration = null;
    shownOccasion = occasion;
  }
  const found = OCCASIONS.find(({ id }) => id === occasion);
  if (!found) return;
  const style = styleFor(config, found.id);
  if (decoration) decoration.update(style, config.visitorToggle);
  else {
    decoration = new Decoration({
      occasion: found,
      style,
      toggle: config.visitorToggle,
      onToggle: (off) => (turnedOff = off),
    });
  }
}

addEventListener('message', (event: MessageEvent<PreviewMessage>) => {
  if (event.origin !== location.origin || event.source !== parent) return;
  showPage(event.data);
  showDecoration(event.data);
});
parent.postMessage('ready', location.origin);
