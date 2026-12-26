// Browser tests for the site. The site has no build step; this only drives it in a real browser.
// run: npx playwright test        replay a monkey run: SEED=12345 npm run test:monkey
const { defineConfig, devices } = require('@playwright/test');
const CI = !!process.env.CI;

module.exports = defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 2 : 0,
  timeout: 30_000,
  reporter: CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    ...devices['Desktop Chrome'],
    viewport: { width: 1525, height: 830 },
    channel: CI ? undefined : 'chrome',          // here: your own Chrome. on CI: Playwright's Chromium
    baseURL: 'http://localhost:8791',
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'PORT=8791 python3 tools/serve.py',
    url: 'http://localhost:8791/index.html',
    reuseExistingServer: !CI,
  },
});
