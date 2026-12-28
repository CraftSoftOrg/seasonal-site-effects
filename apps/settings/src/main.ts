import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/800.css';
import {
  BANNER_COLOR,
  DAY_LIMITS,
  daysAfterLimits,
  MODES,
  NOTICE_FIELDS,
  OCCASIONS,
  STYLE_FIELDS,
  TOGGLE_FIELDS,
  defaultConfig,
  nextMainDay,
  nextPeriod,
  styleFor,
  type ConfigIssue,
  type Banner,
  type Notice,
  type SiteConfig,
  type Style,
} from '../../../packages/core/src/settings.js';
import { choice, color, days, field as input, several, slider, tabs, toggle, type Control } from './controls.js';
import { h } from './dom.js';
import { LANGUAGES, formatDate, translator, type Language, type TextKey, type Translate } from './i18n.js';
import type { Background, PreviewMessage } from './preview-message.js';
import { faintBanners, loadDraft, openText, readingWarnings, saveDraft, toText, type BannerId } from './settings.js';
import './style.css';

const DEVICES = { desktop: { width: 1280, height: 800 }, phone: { width: 375, height: 720 } } as const;
type Device = keyof typeof DEVICES;
const HOSTS = ['hosting', 'wordpress', 'deploy'] as const;
type Host = (typeof HOSTS)[number];

type Part = 'decoration' | 'banner';

let { config, language } = loadDraft();
const now = new Date();
const view = {
  part: 'decoration' as Part,
  occasion: soonestOccasion(),
  /** The banner being edited. */
  banner: 'always' as BannerId,
  ownStyle: false,
  device: 'desktop' as Device,
  background: 'light' as Background,
  image: null as string | null,
  host: 'hosting' as Host,
};
if (config.mode === 'fixed' && config.fixedOccasion) view.occasion = config.fixedOccasion;

let t: Translate = translator(language);
let controls: Control[] = [];
let resized = (): void => {};
const frame = h('iframe', { src: './preview.html' });

function soonestOccasion(): string {
  const enabled = OCCASIONS.filter(({ id }) => config.occasions[id]!.enabled);
  const starts = (enabled.length ? enabled : OCCASIONS).map((occasion) => ({
    id: occasion.id,
    start: nextPeriod(occasion, config.occasions[occasion.id]!, now)?.start ?? '9999',
  }));
  return starts.sort((a, b) => a.start.localeCompare(b.start))[0]!.id;
}

const localDate = (date: Date): string =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
const monthName = (date: Date, locale: string): string =>
  date.toLocaleDateString(locale, { month: language === 'vi' ? 'numeric' : 'long' });
const selected = () => OCCASIONS.find(({ id }) => id === view.occasion)!;
const occasionName = (id: string): string => t(`occasion.${id}` as TextKey);
const bannerName = (id: BannerId): string => (id === 'always' ? t('banner.always') : occasionName(id));
const settingsOf = (id: string) => config.occasions[id]!;

/** What the preview shows. An occasion that is off can be previewed too; a notice says the website does not show it. */
function previewedOccasion(): string | null {
  if (view.part === 'banner' && view.banner !== 'always') return view.banner;
  if (config.mode === 'off') return null;
  if (config.mode === 'fixed') return config.fixedOccasion ?? null;
  return view.occasion;
}

function sendPreview(): void {
  const message: PreviewMessage = {
    config,
    occasion: previewedOccasion(),
    editingBanner: view.part === 'banner' && view.banner === 'always',
    background: view.background === 'image' && !view.image ? 'light' : view.background,
    image: view.image,
    language,
  };
  frame.contentWindow?.postMessage(message, location.origin);
}

/** Shows the current state everywhere. Every change ends here. */
function refresh(): void {
  for (const control of controls) control.refresh();
  sendPreview();
}

/** Removes the undo button: after a newer change it would throw that change away. */
let dropUndo = (): void => {};

function change(edit: (draft: SiteConfig) => void): void {
  dropUndo();
  dropUndo = () => {};
  edit(config);
  saveDraft({ config, language });
  refresh();
}

function selectOccasion(id: string): void {
  view.occasion = id;
  if (config.mode === 'fixed') change((draft) => (draft.fixedOccasion = id));
  else refresh();
}

// ---- Parts of the page ----

function languageSwitch(): Control {
  return choice(t('language'), Object.entries(LANGUAGES) as [Language, string][], () => language, (value) => {
    language = value;
    saveDraft({ config, language });
    build();
    document.querySelector<HTMLInputElement>('.language input:checked')?.focus();
  });
}

/** One leaf of a tear-off calendar per occasion: the next date of a holiday, the months of a season. */
function calendarLeaves(): Control {
  const leaves = OCCASIONS.map((occasion) => {
    const weekday = h('span', { class: 'weekday' });
    const day = h('span', { class: 'day' });
    const month = h('span', { class: 'month' });
    const state = h('span', { class: 'state' });
    const button = h(
      'button',
      { type: 'button', class: 'leaf', onclick: () => selectOccasion(occasion.id) },
      weekday,
      day,
      month,
      h('strong', {}, occasion.kind === 'season' ? t(`leaf.${occasion.id}` as TextKey) : occasionName(occasion.id), state),
    );
    const update = () => {
      const settings = settingsOf(occasion.id);
      const period = nextPeriod(occasion, settings, now);
      const main = period && occasion.date(period.year);
      const date = main ? new Date(`${main}T12:00:00`) : null;
      button.setAttribute('aria-pressed', String(view.occasion === occasion.id));
      const off = config.mode === 'off' || (config.mode === 'auto' && !settings.enabled);
      button.classList.toggle('off', off);
      state.textContent = !off ? '' : occasion.kind === 'season' ? ` ${t('occasion.off')}` : ` (${t('occasion.off')})`;
      if (occasion.lastDate && main) {
        const monthOf = (isoDate: string) => Number(isoDate.slice(5, 7));
        weekday.textContent = t('leaf.months');
        day.textContent = `${monthOf(main)}–${monthOf(occasion.lastDate(Number(main.slice(0, 4))))}`;
        return;
      }
      const locale = language === 'vi' ? 'vi-VN' : 'en-GB';
      weekday.textContent = date?.toLocaleDateString(locale, { weekday: 'long' }) ?? '';
      day.textContent = date ? String(date.getDate()) : '?';
      month.textContent = date ? t('leaf.month', { month: monthName(date, locale), year: String(date.getFullYear()) }) : '';
      // Printed calendars use red for Sundays and green for the other days.
      button.classList.toggle('sunday', date?.getDay() === 0);
    };
    return { kind: occasion.kind, button, update };
  });
  const row = (kind: 'holiday' | 'season', label: string) =>
    h(
      'section',
      {},
      h('h2', {}, label),
      h('div', { class: `leaves ${kind}`, role: 'group', 'aria-label': label }, ...leaves.filter((leaf) => leaf.kind === kind).map(({ button }) => button)),
    );
  return {
    element: h('div', { class: 'calendar' }, row('holiday', t('holidays')), row('season', t('seasons'))),
    refresh: () => leaves.forEach(({ update }) => update()),
  };
}

function shownWhen(control: Control, condition: () => boolean): Control {
  return {
    element: control.element,
    refresh: () => {
      control.element.hidden = !condition();
      control.refresh();
    },
  };
}

function group(title: string, ...parts: Control[]): Control {
  return {
    element: h('section', { class: 'group' }, h('h2', {}, title), ...parts.map(({ element }) => element)),
    refresh: () => parts.forEach((part) => part.refresh()),
  };
}

function whenGroup(): Control {
  const isAuto = () => config.mode === 'auto';
  const period = h('p', { class: 'note', id: 'period' });
  return group(
    t('when'),
    choice(t('mode'), MODES.map((mode) => [mode, t(`mode.${mode}`)]), () => config.mode, (mode) =>
      change((draft) => {
        draft.mode = mode;
        if (mode === 'fixed') draft.fixedOccasion = view.occasion;
        else delete draft.fixedOccasion;
      }),
    ),
    shownWhen(
      choice(
        t('fixedOccasion'),
        OCCASIONS.map(({ id }) => [id, occasionName(id)]),
        () => config.fixedOccasion ?? view.occasion,
        selectOccasion,
      ),
      () => config.mode === 'fixed',
    ),
    shownWhen(
      toggle(
        () => t('enabled', { occasion: occasionName(view.occasion) }),
        () => settingsOf(view.occasion).enabled,
        (enabled) => change((draft) => (draft.occasions[view.occasion]!.enabled = enabled)),
      ),
      isAuto,
    ),
    ...(['daysBefore', 'daysAfter'] as const).map((key) =>
      shownWhen(
        days(t(key), () => (key === 'daysAfter' ? daysAfterLimits(selected()) : DAY_LIMITS), () => settingsOf(view.occasion)[key], (value) =>
          change((draft) => (draft.occasions[view.occasion]![key] = value)),
        ),
        () => isAuto() && settingsOf(view.occasion).enabled,
      ),
    ),
    shownWhen(
      {
        element: period,
        refresh: () => {
          const next = nextPeriod(selected(), settingsOf(view.occasion), now);
          period.textContent = next
            ? t('period', { start: formatDate(next.start, language), end: formatDate(next.end, language) })
            : t('period.none');
        },
      },
      () => isAuto() && settingsOf(view.occasion).enabled,
    ),
  );
}

function lookGroup(): Control {
  const own = () => settingsOf(view.occasion).style;
  const style = (): Style => (view.ownStyle ? styleFor(config, view.occasion) : config.style);
  const set = <K extends keyof Style>(key: K, value: Style[K]) =>
    change((draft) => {
      if (view.ownStyle) draft.occasions[view.occasion]!.style[key] = value;
      else draft.style[key] = value;
    });

  /** Adds a note when a shared value has no effect because the selected occasion has its own. */
  const field = (key: keyof Style, control: Control, condition: () => boolean = () => true): Control => {
    const note = h('p', { class: 'note' });
    const element = h('div', { 'data-field': key }, control.element, note);
    return shownWhen(
      {
        element,
        refresh: () => {
          control.refresh();
          note.hidden = view.ownStyle || own()[key] === undefined;
          note.textContent = t('override.note', { occasion: occasionName(view.occasion) });
        },
      },
      condition,
    );
  };
  const options = <K extends 'density' | 'speed' | 'size' | 'area'>(key: K, condition: () => boolean) =>
    field(
      key,
      choice(
        t(key),
        STYLE_FIELDS[key].values.map((value) => [value, t(`${key}.${value}` as TextKey)] as [Style[K], string]),
        () => style()[key],
        (value) => set(key, value),
      ),
      condition,
    );
  const onOff = (key: 'motion' | 'frame' | 'showOnMobile') =>
    field(key, toggle(() => t(key), () => style()[key], (value) => set(key, value)));
  const percent = (key: 'opacity' | 'edgeWidth', condition?: () => boolean) =>
    field(key, slider(t(key), STYLE_FIELDS[key], () => style()[key], (value) => set(key, value)), condition);
  const moving = () => style().motion;

  const scope = (() => {
    const all = choice<'all' | 'one'>(
      t('scope'),
      [['all', t('scope.all')], ['one', '']],
      () => (view.ownStyle ? 'one' : 'all'),
      (value) => {
        view.ownStyle = value === 'one';
        refresh();
      },
    );
    const text = all.element.querySelectorAll('span')[1]!;
    return {
      element: all.element,
      refresh: () => {
        text.textContent = t('scope.one', { occasion: occasionName(view.occasion) });
        all.refresh();
      },
    };
  })();
  const clear = h('button', {
    type: 'button',
    class: 'quiet',
    onclick: () => {
      change((draft) => (draft.occasions[view.occasion]!.style = {}));
      scope.element.querySelector<HTMLInputElement>('input:checked')?.focus();
    },
  });

  return group(
    t('look'),
    scope,
    shownWhen(
      { element: clear, refresh: () => (clear.textContent = t('override.clear', { occasion: occasionName(view.occasion) })) },
      () => Object.keys(own()).length > 0,
    ),
    percent('opacity'),
    onOff('motion'),
    options('density', moving),
    options('speed', moving),
    options('size', moving),
    options('area', moving),
    percent('edgeWidth', () => moving() && style().area === 'edge'),
    onOff('frame'),
    field(
      'frameSides',
      several(
        t('frameSides'),
        STYLE_FIELDS.frameSides.values.map((side) => [side, t(`side.${side}`)]),
        () => style().frameSides,
        (sides) => set('frameSides', sides),
      ),
      () => style().frame,
    ),
    field('bloom', toggle(() => t('bloom'), () => style().bloom, (value) => set('bloom', value)), () => style().frame && style().frameSides.length > 0),
    onOff('showOnMobile'),
  );
}

/** The color to come back to after comparing with the usual one. Forgotten when other settings are opened. */
const ownColors = new WeakMap<object, string>();

/** The banner for any time, or the one that replaces it during an occasion. */
function bannerGroups(): Control[] {
  const occasion = () => OCCASIONS.find(({ id }) => id === view.banner);
  const bannerIn = (from: SiteConfig): Banner | Notice => (view.banner === 'always' ? from.banner : from.occasions[view.banner]!.notice);
  const banner = () => bannerIn(config);
  const set = (values: Partial<Banner> | Partial<Notice>) => change((draft) => Object.assign(bannerIn(draft), values));
  const hasText = () => banner().text !== '';
  const note = (read: () => string): Control => {
    const element = h('p', { class: 'note' });
    return { element, refresh: () => (element.textContent = read()) };
  };
  const { text, countdown, position, opacity, textSize } = NOTICE_FIELDS;
  const dates = { min: '2020-01-01', max: '2099-12-31' };

  const target = choice<BannerId>(
    t('banner.when'),
    ['always', ...OCCASIONS.map(({ id }) => id)].map((id) => [id, bannerName(id)]),
    () => view.banner,
    (id) => {
      view.banner = id;
      refresh();
    },
  );
  target.element.classList.add('banners');
  const which = group(
    t('banner.which'),
    target,
    note(() => {
      if (view.banner === 'always') return t('banner.always.help');
      const next = nextPeriod(occasion()!, settingsOf(view.banner), now);
      const name = occasionName(view.banner);
      return next
        ? t('banner.occasion.help', { occasion: name, start: formatDate(next.start, language), end: formatDate(next.end, language) })
        : t('banner.occasion.noDate', { occasion: name });
    }),
  );

  const words = group(
    t('banner.words'),
    input('text', t('message.text'), () => banner().text, (value) => set({ text: value.replace(/\s+/g, ' ').trimStart() }), {
      hint: t('message.hint', { max: String(text.max) }),
      maxlength: text.max,
      placeholder: t('message.example'),
    }),
    shownWhen(
      input('date', t('message.from'), () => config.banner.from, (from) => set({ from }), { hint: t('message.from.hint'), ...dates }),
      () => hasText() && view.banner === 'always',
    ),
    shownWhen(
      input(
        'date',
        t('message.until'),
        () => banner().until,
        // Without a last day there is nothing to count down to.
        (until) => set({ until, ...(until === '' && banner().countdown === 'until' ? { countdown: 'none' } : {}) }),
        { hint: () => t(view.banner === 'always' ? 'message.until.hint.always' : 'message.until.hint'), ...dates },
      ),
      hasText,
    ),
    shownWhen(
      choice(
        t('message.countdown'),
        countdown.values.map((value) => [value, t(`message.countdown.${value}`)]),
        () => banner().countdown,
        (value) => set({ countdown: value }),
        // A season starts on its main day, so by default there is nothing to count down to.
        (value) =>
          value === 'none' ||
          value === banner().countdown ||
          (value === 'until' ? banner().until !== '' : view.banner !== 'always' && settingsOf(view.banner).daysBefore > 0),
      ),
      // Nothing to choose from until there is a day to count to.
      () => hasText() && (view.banner !== 'always' || banner().until !== ''),
    ),
    shownWhen(
      note(() => {
        const found = occasion();
        const date = found && nextMainDay(found, settingsOf(found.id), now);
        return date ? t('message.mainDay', { date: formatDate(date, language) }) : '';
      }),
      () => hasText() && banner().countdown === 'mainDay',
    ),
  );

  const spots = choice(
    t('message.position'),
    position.values.map((value) => [value, t(`message.position.${value}`)]),
    () => banner().position,
    (value) => set({ position: value }),
  );
  spots.element.classList.add('spots');
  const look = group(
    t('look'),
    spots,
    shownWhen(note(() => t('message.position.phone')), () => /left|right/.test(banner().position)),
    choice(
      t('message.color'),
      [['usual', t('message.color.usual')], ['own', t('message.color.own')]],
      () => (banner().color ? 'own' : 'usual'),
      (value) => {
        if (value === 'own') return set({ color: ownColors.get(banner()) ?? occasion()?.color ?? BANNER_COLOR });
        ownColors.set(banner(), banner().color);
        set({ color: '' });
      },
    ),
    shownWhen(color(t('message.color.pick'), () => banner().color, (value) => set({ color: value })), () => banner().color !== ''),
    slider(t('message.opacity'), opacity, () => banner().opacity, (value) => set({ opacity: value })),
    choice(
      t('message.textSize'),
      textSize.values.map((value) => [value, t(`size.${value}`)]),
      () => banner().textSize,
      (value) => set({ textSize: value }),
    ),
  );
  return [which, words, shownWhen(look, hasText)];
}

function visitorGroup(): Control {
  const corner = choice(
    t('corner'),
    TOGGLE_FIELDS.corner.values.map((value) => [value, t(`corner.${value}`)]),
    () => config.visitorToggle.corner,
    (value) => change((draft) => (draft.visitorToggle.corner = value)),
  );
  corner.element.classList.add('corners');
  return group(
    t('visitor'),
    toggle(() => t('visible'), () => config.visitorToggle.visible, (value) => change((draft) => (draft.visitorToggle.visible = value))),
    shownWhen(corner, () => config.visitorToggle.visible),
  );
}

/** What to know about the decoration in the preview. */
function decorationNotes(): string[] {
  if (config.mode === 'off') return [t('notice.off')];
  const shown = previewedOccasion()!;
  const style = styleFor(config, shown);
  const hasFrame = style.frame && style.frameSides.length > 0;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const list: string[] = [];
  if (config.mode === 'auto' && !settingsOf(shown).enabled) list.push(t('notice.disabled', { occasion: occasionName(shown) }));
  if (config.mode === 'fixed') list.push(t('notice.fixed', { occasion: occasionName(shown) }));
  if (!style.motion && !hasFrame) list.push(t('notice.empty'));
  else if (view.device === 'phone' && !style.showOnMobile) list.push(t('notice.mobile'));
  else if (style.motion && calm) list.push(t('notice.calm'));
  if (hasFrame && style.bloom && !calm && (view.device === 'desktop' || style.showOnMobile)) list.push(t('notice.scroll'));
  return list;
}

/** When the website shows the banner that is being edited, if that is not now or not at all. */
function bannerNotes(): string[] {
  const today = localDate(now);
  const date = (isoDate: string) => ({ date: formatDate(isoDate, language) });
  if (view.banner === 'always') {
    const { text, from, until } = config.banner;
    if (!text) return [];
    if (until && until < today) return [t('banner.expired', date(until))];
    if (until && from > until) return [t('banner.reversed')];
    const replaced = OCCASIONS.filter(({ id }) => settingsOf(id).notice.text).map(({ id }) => occasionName(id));
    return [
      ...(from > today ? [t('banner.starts', date(from))] : []),
      ...(replaced.length ? [t('banner.replaced', { occasions: replaced.join(', ') })] : []),
    ];
  }

  const name = { occasion: occasionName(view.banner) };
  const { notice, enabled } = settingsOf(view.banner);
  if (!notice.text) return config.banner.text ? [t('banner.fallback', name)] : [];
  if (notice.until && notice.until < today) return [t('banner.expired', date(notice.until))];
  const list: string[] = [];
  const start = nextPeriod(OCCASIONS.find(({ id }) => id === view.banner)!, settingsOf(view.banner), now)?.start;
  if (config.mode === 'auto' && start && notice.until && notice.until < start) list.push(t('banner.expiresFirst', { ...date(notice.until), ...name }));
  const showing = config.mode === 'auto' ? enabled : config.mode === 'fixed' && config.fixedOccasion === view.banner;
  if (!showing) list.push(t('banner.notShowing', name));
  return list;
}

function stage(): Control {
  const screen = h('div', { class: 'screen' }, frame);
  const box = h('div', { class: 'stage' }, screen);
  const fit = () => {
    const { width, height } = DEVICES[view.device];
    // Set in the style sheet: how much of the window the preview may take.
    const css = getComputedStyle(box);
    const room = box.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
    const share = Number(css.getPropertyValue('--window-share'));
    const scale = Math.min(1, room / width, (innerHeight * share) / height);
    if (scale <= 0) return;
    // The frame keeps its real size, so the decoration follows the rules of that screen.
    frame.style.width = `${width}px`;
    frame.style.height = `${height}px`;
    frame.style.transform = `scale(${scale})`;
    screen.style.width = `${width * scale}px`;
    screen.style.height = `${height * scale}px`;
  };
  resized = fit;
  new ResizeObserver(fit).observe(box);

  const problem = h('p', { class: 'problem', role: 'alert' });
  const picture = h('input', {
    type: 'file',
    accept: 'image/png,image/jpeg,image/webp',
    onchange: async () => {
      const file = picture.files?.[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      const test = new Image();
      test.src = url;
      try {
        await test.decode();
        if (view.image) URL.revokeObjectURL(view.image);
        view.image = url;
        problem.textContent = '';
      } catch {
        URL.revokeObjectURL(url);
        problem.textContent = t('image.broken');
      }
      refresh();
    },
  });
  const chooser = shownWhen(
    {
      element: h('div', { class: 'image' }, h('label', {}, t('image.choose'), picture), h('p', { class: 'note' }, t('image.private')), problem),
      refresh: () => {},
    },
    () => view.background === 'image',
  );
  const device = choice(
    t('device'),
    (Object.keys(DEVICES) as Device[]).map((key) => [key, t(`device.${key}`)]),
    () => view.device,
    (value) => {
      view.device = value;
      refresh();
    },
  );
  const background = choice<Background>(
    t('background'),
    (['light', 'dark', 'image'] as const).map((key) => [key, t(`background.${key}`)]),
    () => view.background,
    (value) => {
      view.background = value;
      refresh();
    },
  );
  const notice = h('p', { class: 'notice', role: 'status' });
  return {
    element: h('section', { class: 'preview', 'aria-label': t('preview') }, h('div', { class: 'toolbar' }, device.element, background.element), chooser.element, box, notice),
    refresh: () => {
      for (const part of [device, background, chooser]) part.refresh();
      frame.title = t('preview');
      const text = (view.part === 'banner' ? bannerNotes() : decorationNotes()).join(' ');
      if (notice.textContent !== text) notice.textContent = text;
      fit();
    },
  };
}

function describe({ path, code, used }: ConfigIssue): string {
  if (code === 'notObject' && !path) return t('issue.root');
  return t(`issue.${code}`, { path, used: String(used) });
}

function pasteDialog(onOpened: (config: SiteConfig) => void) {
  const id = 'old-config';
  const area = h('textarea', { id, rows: 12, spellcheck: 'false' });
  const problems = h('div', { class: 'problem', role: 'alert' });
  const apply = () => {
    const opened = openText(area.value);
    if ('config' in opened) {
      dialog.close();
      onOpened(opened.config);
    } else if (opened.problem === 'notJson') problems.replaceChildren(t('paste.notJson'));
    else problems.replaceChildren(t('paste.issues'), h('ul', {}, ...opened.issues.map((issue) => h('li', {}, describe(issue)))));
  };
  const dialog = h(
    'dialog',
    { 'aria-labelledby': 'paste-title' },
    h('h2', { id: 'paste-title' }, t('paste')),
    h('p', {}, t('paste.help')),
    h('label', { for: id }, t('paste.field')),
    area,
    problems,
    h(
      'div',
      { class: 'actions' },
      h('button', { type: 'button', class: 'primary', onclick: apply }, t('paste.apply')),
      h('button', { type: 'button', onclick: () => dialog.close() }, t('paste.cancel')),
    ),
  );
  return {
    dialog,
    open: () => {
      area.value = '';
      problems.replaceChildren();
      dialog.showModal();
    },
  };
}

function output(): Control {
  const warning = h('p', { class: 'warning', role: 'status' });
  const status = h('p', { class: 'status', role: 'status' });
  const text = h('textarea', { id: 'config', rows: 14, readonly: true, spellcheck: 'false' });
  const details = h('details', {}, h('summary', {}, t('config')), h('label', { for: 'config', class: 'hidden' }, t('config')), text);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(toText(config));
      status.replaceChildren(t('copied'));
      document.querySelector('.guide')?.scrollIntoView({ block: 'nearest' });
    } catch {
      details.open = true;
      text.focus();
      text.select();
      status.replaceChildren(t('copy.manual'));
    }
  };
  /** Replaces all settings and offers one step back. */
  const replace = (next: SiteConfig, message: string) => {
    const before = { config, occasion: view.occasion, ownStyle: view.ownStyle };
    config = next;
    view.ownStyle = false;
    if (config.fixedOccasion) view.occasion = config.fixedOccasion;
    change(() => {});
    const undo = () => {
      config = before.config;
      view.occasion = before.occasion;
      view.ownStyle = before.ownStyle;
      change(() => {});
      resetButton.focus();
    };
    status.replaceChildren(message, ' ', h('button', { type: 'button', class: 'quiet', onclick: undo }, t('undo')));
    dropUndo = () => status.replaceChildren();
  };
  const paste = pasteDialog((opened) => replace(opened, t('paste.done')));
  const resetButton = h('button', { type: 'button', onclick: () => replace(defaultConfig(), t('reset.done')) }, t('reset'));

  return {
    element: h(
      'section',
      { class: 'output' },
      warning,
      h(
        'div',
        { class: 'actions' },
        h('button', { type: 'button', class: 'primary', onclick: copy }, t('copy')),
        h('button', { type: 'button', onclick: paste.open }, t('paste')),
        resetButton,
      ),
      status,
      details,
      paste.dialog,
    ),
    refresh: () => {
      text.value = toText(config);
      const reasons = readingWarnings(config).map((reason) => t(`warning.${reason}`));
      const faint = faintBanners(config, localDate(now)).map(bannerName);
      if (faint.length) reasons.push(t('warning.banner', { banners: faint.join(', ') }));
      const message = reasons.length ? t('warning', { reasons: reasons.join(', ') }) : '';
      if (warning.textContent !== message) warning.textContent = message;
    },
  };
}

function guide(): Control {
  const steps = h('ol', {});
  const host = choice(
    t('guide.host'),
    HOSTS.map((key) => [key, t(`guide.${key}`)]),
    () => view.host,
    (value) => {
      view.host = value;
      refresh();
    },
  );
  return {
    element: h('section', { class: 'guide' }, h('h2', {}, t('guide')), host.element, steps),
    refresh: () => {
      host.refresh();
      steps.replaceChildren(...([1, 2, 3, 4] as const).map((step) => h('li', {}, t(`guide.${view.host}.${step}`))));
    },
  };
}

function build(): void {
  t = translator(language);
  document.documentElement.lang = language;
  document.title = t('title');
  const switcher = languageSwitch();
  const leaves = calendarLeaves();
  const parts: Record<Part, Control[]> = { decoration: [leaves, whenGroup(), lookGroup(), visitorGroup()], banner: bannerGroups() };
  const section = (part: Part) =>
    h('div', { class: `part ${part}` }, h('p', { class: 'about' }, t(`part.${part}.help`)), ...parts[part].map(({ element }) => element));
  const sections = { decoration: section('decoration'), banner: section('banner') };
  const switchParts = tabs<Part>(
    t('part'),
    (['decoration', 'banner'] as const).map((part) => [part, t(`part.${part}`), sections[part]]),
    () => view.part,
    (part) => {
      view.part = part;
      refresh();
    },
  );
  const preview = stage();
  const result = output();
  const steps = guide();
  controls = [switcher, switchParts, ...parts.decoration, ...parts.banner, preview, result, steps];
  switcher.element.classList.add('language');
  document.body.replaceChildren(
    h('header', {}, h('div', {}, h('h1', {}, t('title')), h('p', {}, t('intro'))), switcher.element),
    h(
      'main',
      {},
      h('div', { class: 'panel' }, switchParts.element, sections.decoration, sections.banner),
      preview.element,
      h('div', { class: 'finish' }, result.element, steps.element),
    ),
  );
  refresh();
}

addEventListener('resize', () => resized());
// The preview asks for the settings every time it (re)loads.
addEventListener('message', (event) => {
  if (event.origin === location.origin && event.source === frame.contentWindow && event.data === 'ready') sendPreview();
});
build();
