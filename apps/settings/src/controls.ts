import { h } from './dom.js';

/** A control and the function that shows the current value in it. */
export interface Control {
  element: HTMLElement;
  refresh: () => void;
}

let nextId = 0;
const newId = (): string => `control-${(nextId += 1)}`;

export function choice<V extends string>(
  label: string,
  options: [V, string][],
  read: () => V,
  write: (value: V) => void,
  available: (value: V) => boolean = () => true,
): Control {
  const name = newId();
  const inputs = options.map(([value]) =>
    h('input', { type: 'radio', name, value, onchange: () => write(value) }),
  );
  const items = options.map(([, text], index) => h('label', {}, inputs[index], h('span', {}, text)));
  return {
    element: h('fieldset', { class: 'field choice' }, h('legend', {}, label), h('div', { class: 'options' }, ...items)),
    refresh: () =>
      inputs.forEach((input, index) => {
        input.checked = input.value === read();
        items[index]!.hidden = !available(input.value as V);
      }),
  };
}

export function several<V extends string>(
  label: string,
  options: [V, string][],
  read: () => V[],
  write: (value: V[]) => void,
): Control {
  const inputs = options.map(([value]) =>
    h('input', {
      type: 'checkbox',
      value,
      onchange: () => write(options.map(([option]) => option).filter((_, index) => inputs[index]!.checked)),
    }),
  );
  const items = options.map(([, text], index) => h('label', {}, inputs[index], h('span', {}, text)));
  return {
    element: h('fieldset', { class: 'field choice' }, h('legend', {}, label), h('div', { class: 'options' }, ...items)),
    refresh: () => inputs.forEach((input) => (input.checked = read().includes(input.value as V))),
  };
}

export function toggle(label: () => string, read: () => boolean, write: (value: boolean) => void): Control {
  const input = h('input', { type: 'checkbox', role: 'switch', onchange: () => write(input.checked) });
  const text = h('span', {});
  return {
    element: h('label', { class: 'field switch' }, text, input),
    refresh: () => {
      text.textContent = label();
      input.checked = read();
    },
  };
}

export function slider(
  label: string,
  { min, max }: { min: number; max: number },
  read: () => number,
  write: (value: number) => void,
): Control {
  const id = newId();
  const input = h('input', { type: 'range', id, min, max, oninput: () => write(Number(input.value)) });
  const output = h('output', { for: id });
  return {
    element: h('div', { class: 'field slider' }, h('label', { for: id }, label), output, input),
    refresh: () => {
      input.value = String(read());
      output.textContent = `${read()}%`;
      input.style.setProperty('--share', String((read() - min) / (max - min)));
    },
  };
}

export function days(
  label: string,
  limits: () => { min: number; max: number },
  read: () => number,
  write: (value: number) => void,
): Control {
  const id = newId();
  const input = h('input', {
    type: 'number',
    id,
    inputmode: 'numeric',
    // An empty or partly typed number is left alone until the field is left.
    oninput: () => {
      if (input.value !== '' && input.validity.valid) write(Number(input.value));
    },
    onchange: () => {
      const { min, max } = limits();
      const value = Math.round(Number(input.value));
      write(input.value === '' ? read() : Math.min(max, Math.max(min, value)));
      input.value = String(read());
    },
  });
  return {
    element: h('div', { class: 'field days' }, h('label', { for: id }, label), input),
    refresh: () => {
      input.min = String(limits().min);
      input.max = String(limits().max);
      if (document.activeElement !== input) input.value = String(read());
    },
  };
}

export function color(label: string, read: () => string, write: (value: string) => void): Control {
  const id = newId();
  const input = h('input', { type: 'color', id, oninput: () => write(input.value) });
  return {
    element: h('div', { class: 'field color' }, h('label', { for: id }, label), input),
    refresh: () => {
      if (read() && input.value !== read()) input.value = read();
    },
  };
}

/** Tabs that show one part of the page at a time. */
export function tabs<V extends string>(
  label: string,
  parts: [V, string, HTMLElement][],
  read: () => V,
  write: (value: V) => void,
): Control {
  const id = newId();
  const buttons = parts.map(([value, text, panel], index) => {
    panel.id = `${id}-panel-${index}`;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', `${id}-tab-${index}`);
    return h(
      'button',
      { type: 'button', role: 'tab', id: `${id}-tab-${index}`, 'aria-controls': panel.id, onclick: () => write(value) },
      text,
    );
  });
  const element = h('div', { class: 'tabs', role: 'tablist', 'aria-label': label }, ...buttons);
  element.addEventListener('keydown', (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    // With a modifier it is a shortcut of the browser, such as going back.
    if (!step || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    const next = (parts.findIndex(([value]) => value === read()) + step + parts.length) % parts.length;
    write(parts[next]![0]);
    buttons[next]!.focus();
  });
  return {
    element,
    refresh: () =>
      parts.forEach(([value, , panel], index) => {
        const active = value === read();
        buttons[index]!.setAttribute('aria-selected', String(active));
        buttons[index]!.tabIndex = active ? 0 : -1;
        panel.hidden = !active;
      }),
  };
}

/** One line of text or a date. The value may come back changed, so it is only shown again after the field is left. */
export function field(
  type: 'text' | 'date',
  label: string,
  read: () => string,
  write: (value: string) => void,
  { hint, ...properties }: { hint: string | (() => string); maxlength?: number; placeholder?: string; min?: string; max?: string },
): Control {
  const id = newId();
  // Text can be too long only when old settings are opened, as emoji count double here. It must stay editable.
  const usable = () => type === 'text' || input.validity.valid;
  const input = h('input', {
    type,
    id,
    ...properties,
    autocomplete: 'off',
    'aria-describedby': `${id}-hint`,
    oninput: () => {
      // While a date is typed it can be incomplete, or in the year 2 on the way to 2027.
      if (usable()) write(input.value);
    },
    onblur: () => {
      const value = input.value.trim();
      // Leaving an untouched field is not a change.
      if (usable() && value !== read()) write(value);
      input.value = read();
    },
  });
  const help = h('p', { class: 'note', id: `${id}-hint` });
  return {
    element: h('div', { class: 'field words' }, h('label', { for: id }, label), input, help),
    refresh: () => {
      help.textContent = typeof hint === 'string' ? hint : hint();
      if (document.activeElement !== input) input.value = read();
    },
  };
}
