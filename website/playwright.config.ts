import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests in a browser, against the mock backend of `ng serve` (USE_MOCK_API).
 *
 *     npm run e2e                                  starts ng serve on :4400 for the tests
 *     E2E_URL=http://localhost:4200 npm run e2e    against a dev server that already runs
 */
const url = process.env['E2E_URL'] ?? 'http://localhost:4400';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  reporter: 'list',
  use: {
    baseURL: url,
    trace: 'off',
    timezoneId: 'Europe/Copenhagen',
    // Without the animations, so nothing is checked while it fades in
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'], viewport: { width: 375, height: 812 } } },
  ],
  webServer: process.env['E2E_URL']
    ? undefined
    : { command: 'npx ng serve --port 4400', url, timeout: 180_000, reuseExistingServer: true },
});
