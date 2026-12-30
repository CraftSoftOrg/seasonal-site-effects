import { StarEffect, defaultCount } from './effect.js';
import { measure } from './measure.js';
import text from './vi.json' with { type: 'json' };

const params = new URLSearchParams(location.search);
const seconds = positive('seconds') ?? 30;
const count = positive('count') ?? defaultCount(innerWidth, innerHeight);

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const measureButton = byId<HTMLButtonElement>('measure');
const toggleButton = byId<HTMLButtonElement>('toggle');
const status = byId('status');

document.title = text.title;
for (const node of document.querySelectorAll<HTMLElement>('[data-text]')) {
  node.textContent = text[node.dataset.text as 'device'];
}
renderContent();

// Show visitors the page without the measuring panel.
if (params.has('demo')) byId('panel').hidden = true;

let preview: StarEffect | null = null;
togglePreview();
toggleButton.addEventListener('click', togglePreview);

measureButton.addEventListener('click', async () => {
  if (preview) togglePreview();
  measureButton.disabled = toggleButton.disabled = true;
  byId('output').hidden = true;
  try {
    const runs = await measure(seconds, count, (index) => {
      status.textContent = text.running.replace('{n}', String(index + 1));
    });
    showResult(runs);
    status.textContent = text.done;
  } catch {
    status.textContent = text.interrupted;
  } finally {
    measureButton.disabled = toggleButton.disabled = false;
  }
});

function togglePreview(): void {
  if (preview) {
    preview.stop();
    preview = null;
  } else {
    preview = new StarEffect(count, true);
    preview.start();
  }
}

function showResult(runs: unknown): void {
  const json = JSON.stringify(
    {
      device: byId<HTMLInputElement>('device').value,
      measuredAt: new Date().toISOString(),
      secondsPerRun: seconds,
      userAgent: navigator.userAgent,
      viewport: { width: innerWidth, height: innerHeight, pixelRatio: devicePixelRatio },
      cpuThreads: navigator.hardwareConcurrency,
      runs,
    },
    null,
    2,
  );
  byId<HTMLTextAreaElement>('result').value = json;
  byId<HTMLAnchorElement>('download').href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  byId('output').hidden = false;
}

function renderContent(): void {
  const main = byId('content');
  const add = (tag: string, content: string, parent: HTMLElement = main) => {
    const node = document.createElement(tag);
    node.textContent = content;
    parent.append(node);
    return node;
  };
  add('h1', text.title);
  add('p', text.lead);
  for (const name of [...text.sections, ...text.sections]) {
    const article = add('article', '');
    add('h2', name, article);
    add('p', text.body, article);
    const button = add('button', text.button, article);
    button.addEventListener('click', () => (button.textContent = text.clicked));
  }
}

function positive(name: string): number | null {
  const value = Number(params.get(name));
  return Number.isFinite(value) && value > 0 ? value : null;
}
