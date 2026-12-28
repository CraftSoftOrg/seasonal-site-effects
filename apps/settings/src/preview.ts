import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/700.css';
import { Decoration, OCCASIONS, noticesFor, styleFor } from '../../../packages/core/src/settings.js';
import { h } from './dom.js';
import { translator, type Language } from './i18n.js';
import type { PreviewMessage } from './preview-message.js';
import './preview.css';

let decoration: Decoration | null = null;
let shownOccasion: string | null = null;
let shownPage = '';
let turnedOff = false;
let closed = false;
let blooming = false;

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
    h('article', { class: 'story' }, h('h2', {}, t('sample.story.title')), h('p', {}, t('sample.story.1')), h('p', {}, t('sample.story.2'))),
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

function showDecoration({ config, occasion, editingBanner }: PreviewMessage): void {
  const found = OCCASIONS.find(({ id }) => id === occasion) ?? null;
  const style = found ? styleFor(config, found.id) : { ...config.style, bloom: false };
  // Trying the visitor buttons must not leave later changes invisible.
  if (occasion !== shownOccasion || turnedOff || closed || style.bloom !== blooming) {
    if (style.bloom && !blooming) scrollTo(0, 0);
    turnedOff = closed = false;
    blooming = style.bloom;
    decoration?.destroy();
    decoration = null;
    shownOccasion = occasion;
  }
  let notices = noticesFor(config, found, new Date());
  if (editingBanner) notices = notices.slice(-1).map((banner) => ({ ...banner, from: '' }));
  if (!found && !decoration && notices.every(({ text }) => !text)) return;
  if (decoration) decoration.update(style, config.visitorToggle, notices);
  else {
    decoration = new Decoration({
      occasion: found,
      style,
      toggle: config.visitorToggle,
      onToggle: (off) => (turnedOff = off),
      notices,
      onNoticeClose: () => (closed = true),
    });
  }
}

addEventListener('message', (event: MessageEvent<PreviewMessage>) => {
  if (event.origin !== location.origin || event.source !== parent) return;
  showPage(event.data);
  showDecoration(event.data);
});
parent.postMessage('ready', location.origin);
