import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * EggBuilds Playwright Configuration
 * Test automation for automation metrics dashboard
 */
export default defineConfig({
  testDir: './egg-tests',
  // Simulated incubation runs take up to 30s, so allow headroom over the 30s default
  timeout: 60_000,
  expect: {
    // Visual tests: tolerate anti-aliasing noise, not real layout or color changes
    toHaveScreenshot: { maxDiffPixelRatio: 0.01 },
  },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['html'],
    ['json', { outputFile: 'test-results.json' }],
    ['list'],
    // JUnit output feeds CircleCI's test summary
    ...(process.env.CI ? [['junit', { outputFile: 'junit-results/results.xml' }] as const] : [])
  ],
  use: {
    // Default: the site files in this checkout, wherever it lives.
    // Set BASE_URL to test a deployed site, e.g. https://eggbuilds.com/
    baseURL: process.env.BASE_URL || pathToFileURL(__dirname + path.sep).href,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    // Uncomment to test in other browsers:
    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },
    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },
  ],
});
