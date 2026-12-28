import { defineConfig, devices } from '@playwright/test';
const port = 4331, size = { viewport: { width: 1440, height: 900 } };
export default defineConfig({
  testDir: 'tests/e2e', fullyParallel: true, workers: process.env.CI ? 2 : 6, forbidOnly: !!process.env.CI, reporter: 'line', timeout: 20_000,
  use: { baseURL: `http://localhost:${port}` },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], ...size } }, { name: 'firefox', use: { ...devices['Desktop Firefox'], ...size } }],
  webServer: {
    // The site with invented notes, kept apart from the real build.
    command: `NOTES_DIR=./tests/fixtures/notes npx astro build --force --outDir .test-dist && node tests/serve.ts .test-dist ${port}`,
    url: `http://localhost:${port}/`, reuseExistingServer: false, timeout: 60_000,
  },
});
