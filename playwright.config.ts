import { defineConfig, devices } from '@playwright/test';

const jsonOutputFile =
  process.env.PLAYWRIGHT_JSON_OUTPUT_FILE || 'playwright-report/results.json';

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  expect: {
    timeout: 10_000,
  },
  fullyParallel: false,
  workers: 1, // Serial execution prevents shared 5x5 grid collisions
  retries: 0,
  reporter: [
    ['list'],
    ['json', { outputFile: jsonOutputFile }],
  ],
  use: {
    baseURL: process.env.UI_BASE_URL || process.env.BASE_URL || 'http://127.0.0.1:3000',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  // Intentionally no webServer block: the evaluator starts API and UI externally.
});