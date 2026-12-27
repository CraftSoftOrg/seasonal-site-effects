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
): Control {
  const name = newId();
  const inputs = options.map(([value]) =>
    h('input', { type: 'radio', name, value, onchange: () => write(value) }),
  );
  const items = options.map(([, text], index) => h('label', {}, inputs[index], h('span', {}, text)));
  return {
    element: h('fieldset', { class: 'field choice' }, h('legend', {}, label), h('div', { class: 'options' }, ...items)),
    refresh: () => inputs.forEach((input) => (input.checked = input.value === read())),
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
