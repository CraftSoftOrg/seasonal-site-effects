import { start } from './start.js';

// Entry for a script tag: <script type="module" src=".../auto.js" data-config="/decor.config.json"></script>
const own = [...document.scripts].find((script) => script.src === import.meta.url);
const tag = own ?? document.querySelector<HTMLScriptElement>('script[type="module"][data-config], script[data-z-index]');
const zIndex = Number.parseInt(tag?.dataset.zIndex ?? '', 10);

void start({ configUrl: tag?.dataset.config, zIndex: Number.isNaN(zIndex) ? undefined : zIndex });
