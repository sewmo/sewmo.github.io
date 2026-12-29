import { availableParallelism, totalmem } from 'node:os';
import { defineConfig, devices } from '@playwright/test';
const port = 4331, size = { viewport: { width: 1440, height: 900 } };
// Each browser needs about 2 GB of memory and two processor cores.
const workers = Math.max(1, Math.min(6, Math.floor(totalmem() / 2 ** 31), Math.floor(availableParallelism() / 2)));
export default defineConfig({
  testDir: 'tests/e2e', fullyParallel: true, workers, forbidOnly: !!process.env.CI, reporter: 'line', timeout: 20_000,
  use: { baseURL: `http://localhost:${port}` },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], ...size } }, { name: 'firefox', use: { ...devices['Desktop Firefox'], ...size } }],
  webServer: {
    // The site with invented notes, kept apart from the real build.
    command: `NOTES_DIR=./tests/fixtures/notes npx astro build --force --outDir .test-dist && node tests/serve.ts .test-dist ${port}`,
    url: `http://localhost:${port}/`, reuseExistingServer: false, timeout: 60_000,
  },
});
