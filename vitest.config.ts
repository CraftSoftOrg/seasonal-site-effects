import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['{packages,apps,spikes}/*/test/**/*.test.ts', 'scripts/*.test.mjs'] },
});
