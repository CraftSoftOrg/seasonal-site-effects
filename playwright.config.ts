import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI,
  webServer: [
    {
      command: 'pnpm --filter @seasonal-site-effects/spike-motion exec vite --port 4311 --strictPort',
      port: 4311,
    },
    // Serves the built files, so run `pnpm build` first.
    { command: 'node scripts/serve.mjs --port 4312', port: 4312 },
  ],
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
  ],
});
