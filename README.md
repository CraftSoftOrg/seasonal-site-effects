# seasonal-site-effects

Decorative layer for websites: Tet, Mid-Autumn, Christmas and the four seasons (off by default), plus a banner. No dependencies, no tracking, never blocks clicks.

- **[Settings page](https://craftsoftorg.github.io/seasonal-site-effects/)** (Vietnamese and English)
- **Install guide:** [English](docs/install.en.md) · [Tiếng Việt](docs/install.md)
- [Releases](https://github.com/CraftSoftOrg/seasonal-site-effects/releases) · [Changelog](CHANGELOG.md) · [MIT licence](LICENSE)

## Try it locally

Needs Node.js 24 and pnpm.

```bash
pnpm install
pnpm demo
```

| Address | Content |
|---|---|
| http://localhost:4300/?decor-preview=tet | Sample website; also `midAutumn`, `christmas`, `spring`, `summer`, `autumn`, `winter` |
| http://localhost:4300/setting/ | Settings page |
| http://localhost:4300/npm/ | Sample that uses the npm package |

Copy settings from the settings page into `examples/html/decor.config.json`, then reload the sample website.
Without `?decor-preview`, the sample follows today's date. `pnpm demo:phone` also opens the server to phones on the same network.

## Layout

| Path | Content |
|---|---|
| `packages/core` | The `@craftsoft/seasonal-site-effects` package |
| `apps/settings` | Settings page |
| `examples` | Sample websites |
| `e2e` | Browser tests |
| `spikes` | Throwaway probes; never imported by `packages` |
| `docs` | [accessibility results](docs/accessibility.md), [picture sources](docs/art.md), release notes (Vietnamese) |

## Development

```bash
pnpm check   # types, lint, tests, build, size limit
pnpm e2e     # browser tests on the built files; run `pnpm exec playwright install` once
```

Pushing a tag such as `v0.1.1` checks and packs `packages/core` in CI. CI publishes it to npm only when the repository variable `NPM_PUBLISH` is `true`; the first version has to be published by hand, then npm can trust the workflow.
