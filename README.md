# seasonal-site-effects

Decorative seasonal and holiday effects for websites. Work in progress: nothing here is ready for use.

## Layout

| Path | Content |
|---|---|
| `packages/core` | The package that will be published |
| `spikes` | Throwaway probes; never imported by `packages` |
| `docs` | Probe reports and release notes (Vietnamese) |

## Development

Needs Node.js 24 and pnpm.

```bash
pnpm install
pnpm check   # types, lint, tests, build, size limit
pnpm e2e     # browser tests; run `pnpm exec playwright install` once
```
