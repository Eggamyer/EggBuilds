import { existsSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import { DashboardPage, type SeedResult } from './pages/dashboard.page';

/**
 * Visual Regression Tests
 * Compares screenshots against approved baselines in visual.spec.ts-snapshots/.
 *
 * Every input is fixed so screenshots are stable: the run history API is
 * mocked, demo results are seeded, the clock, locale and timezone are pinned,
 * and Playwright disables animations while capturing.
 *
 * Baselines are rendered on Linux by CircleCI (fonts and emoji differ on
 * Windows/macOS), so these tests only run on Linux. To approve a visual
 * change, trigger the pipeline with update-snapshots = true and commit the
 * images from that job's artifacts.
 */

test.skip(process.platform !== 'linux', 'Visual baselines are Linux-rendered; these run in CircleCI');

test.use({ locale: 'en-US', timezoneId: 'UTC' });

const NOW = new Date('2026-12-03T06:00:00.000Z');

const DEMO_RESULTS: SeedResult[] = [
  { suite: 'Login Tests', environment: 'dev', status: 'passed' },
  { suite: 'API Tests', environment: 'dev', status: 'failed' },
  { suite: 'UI Component Tests', environment: 'staging', status: 'passed' },
  { suite: 'E2E Smoke Tests', environment: 'staging', status: 'passed' },
  { suite: 'Performance Tests', environment: 'prod', status: 'passed' },
  { suite: 'Security Tests', environment: 'prod', status: 'failed' },
];

function run(day: number, overrides: Record<string, unknown> = {}) {
  return {
    startTime: `2026-12-0${day}T03:05:00.000Z`,
    status: 'passed',
    total: 38,
    passed: 38,
    failed: 0,
    flaky: 0,
    durationMs: 110_000 + day * 4_000,
    failedTests: [],
    commitSha: '3d539c6000000000000000000000000000000000',
    buildUrl: 'https://app.circleci.com/jobs/example/1',
    ...overrides,
  };
}

// Newest first, as the API returns them; the latest run failed with triage
const NIGHTLY_RUNS = [
  run(3, {
    status: 'failed',
    passed: 37,
    failed: 1,
    failedTests: ['Filters › should filter results by status'],
    triage: {
      summary: 'One regression: the status filter no longer filters results.',
      failures: [{
        test: 'Filters › should filter results by status',
        category: 'app_bug',
        confidence: 'high',
        rootCause: 'renderResults() skips the status filter, so cracked eggs stay visible.',
        suggestedFix: 'Restore the status filter in renderResults().',
      }],
    },
  }),
  run(2),
  run(1),
];

/**
 * Skip until a baseline has been approved and committed, so adding a new
 * screenshot never fails CI. Not applied while baselines are being rendered.
 */
function requireBaseline(name: string) {
  const info = test.info();
  if (info.config.updateSnapshots === 'all' || info.config.updateSnapshots === 'changed') return;
  const baseline = info.snapshotPath(name, { kind: 'screenshot' });
  test.skip(!existsSync(baseline), `No approved baseline for ${name} yet; run the update-snapshots pipeline`);
}

async function openDashboard(page: Page) {
  await page.clock.setFixedTime(NOW);
  await page.route(/lambda-url\.[a-z0-9-]+\.on\.aws/, route => route.fulfill({
    contentType: 'application/json',
    headers: { 'Access-Control-Allow-Origin': '*' },
    body: JSON.stringify({ type: 'nightly', runs: NIGHTLY_RUNS }),
  }));

  const dashboard = new DashboardPage(page);
  await dashboard.gotoWithResults(DEMO_RESULTS);
  await expect(dashboard.liveRunEggs).toHaveCount(NIGHTLY_RUNS.length);
  await expect(dashboard.resultCards).toHaveCount(DEMO_RESULTS.length);
  await page.evaluate(() => document.fonts.ready);
  return dashboard;
}

test.describe('Visual', () => {
  test('dashboard at desktop width', async ({ page }) => {
    requireBaseline('dashboard-desktop.png');
    await page.setViewportSize({ width: 1280, height: 900 });
    await openDashboard(page);

    await expect(page).toHaveScreenshot('dashboard-desktop.png', { fullPage: true });
  });

  test('dashboard at mobile width', async ({ page }) => {
    requireBaseline('dashboard-mobile.png');
    await page.setViewportSize({ width: 375, height: 800 });
    await openDashboard(page);

    await expect(page).toHaveScreenshot('dashboard-mobile.png', { fullPage: true });
  });

  test('live test runs with AI triage', async ({ page }) => {
    requireBaseline('live-runs-triage.png');
    await page.setViewportSize({ width: 1280, height: 900 });
    const dashboard = await openDashboard(page);

    await expect(dashboard.liveSection).toHaveScreenshot('live-runs-triage.png');
  });
});
