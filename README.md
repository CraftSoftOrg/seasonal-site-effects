# seasonal-site-effects

Decorative layer for websites: Tet, Mid-Autumn, Christmas and the four seasons (off by default). Not published yet.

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
| `packages/core` | The package that will be published |
| `apps/settings` | Settings page |
| `examples` | Sample websites |
| `e2e` | Browser tests |
| `spikes` | Throwaway probes; never imported by `packages` |
| `docs` | [Install guide](docs/install.md), [accessibility results](docs/accessibility.md), [picture sources](docs/art.md), release notes (Vietnamese) |

## Development

```bash
pnpm check   # types, lint, tests, build, size limit
pnpm e2e     # browser tests on the built files; run `pnpm exec playwright install` once
```

Pushing a tag such as `v1.0.0` publishes `packages/core` from CI. It is refused while the package is private or has no licence.
