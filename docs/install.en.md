# Add the decorations to your website

> Version 0.1. [Tiếng Việt](install.md). Choose your settings on the [settings page](https://craftsoftorg.github.io/seasonal-site-effects/), in Vietnamese or English.

## Install in 3 steps

### Option 1: plain HTML, WordPress, PHP

1. Download `craftsoft-seasonal-site-effects-0.1.1.tgz` from the [releases](https://github.com/CraftSoftOrg/seasonal-site-effects/releases), unpack it, and copy **everything inside** `package/dist` to your website, for example to `/decor/`. Keep the `art` folder.
2. Create `decor.config.json` in the root folder of your website. Get its content with the **Copy settings** button on the settings page.
3. Add one line to `<head>`:

```html
<script type="module" src="/decor/auto.js"></script>
```

Open `https://your-site/?decor-preview=tet` to see an occasion before its date. Other values: `midAutumn`, `christmas`, `spring`, `summer`, `autumn`, `winter`.

If you would rather not host the files, load them from jsDelivr (works once the package is on npm). Always write the full version number:

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/@craftsoft/seasonal-site-effects@0.1.1/dist/auto.js"></script>
```

### Option 2: npm projects (React, Vue, Next.js…)

```bash
npm install @craftsoft/seasonal-site-effects
```

(Works once the package is on npm.) Put `decor.config.json` in your `public` folder, then call once in the browser:

```js
import { start } from '@craftsoft/seasonal-site-effects';

start();
```

During server-side rendering the call does nothing.

## Options

| What | Script tag | npm |
|---|---|---|
| Other place for the config file | `data-config="/files/decor.json"` | `start({ configUrl: '/files/decor.json' })` |
| Stacking order (default 1000) | `data-z-index="50"` | `start({ zIndex: 50 })` |

The config file must be on the **same origin** as the website.

## What you get

- Holidays: Tet, Mid-Autumn, Christmas. Seasons (off until you turn them on): spring, summer, autumn, winter. A holiday wins over a season.
- A banner of up to 120 characters that shows all year or between two days, plus an optional banner for each occasion. Color, one of six places, text size and background strength can be set. Visitors can close it.
- A frame that can open as the visitor scrolls.

Every field is described in [config.schema.json](../packages/core/config.schema.json).

## Change the settings later

Replace the content of `decor.config.json` and reload. On Vercel or Netlify, deploy again.

## Common problems

Every console message starts with `[seasonal-site-effects]`.

| What you see | Cause and fix |
|---|---|
| Nothing, no console message | No enabled occasion today (seasons are off by default). Add `?decor-preview=tet` to the address. |
| Nothing even with the preview | Check in the Network tab that `auto.js` loads. Pages opened with `file://` do not work; use a web server. |
| `could not read /decor.config.json` | Wrong place, or the copied text is incomplete. The defaults are used. |
| A frame but nothing floating | The device asks for reduced motion. This is intended. |
| Changes do not show | Clear the cache of your plugin or CDN. |
| The top frame covers the logo or menu | It is about 100–135 px high on computers and on by default. Turn off the top edge, lower the visibility, or lower `data-z-index`. |

## Content Security Policy

```
script-src 'self'; connect-src 'self'; img-src 'self' data:
```

Add `https://cdn.jsdelivr.net` to `script-src` if you use jsDelivr. No `unsafe-inline` or `unsafe-eval` is needed.

## Privacy

The package only loads its own files and your `decor.config.json`, and sends nothing anywhere. In the visitor's browser it remembers whether decorations were turned off, and which banner was closed in the current tab.
