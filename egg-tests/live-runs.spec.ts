import { test, expect, type Page } from '@playwright/test';
import { DashboardPage } from './pages/dashboard.page';

/**
 * Live Test Runs Tests
 * The section that shows real CI runs from the run history API.
 * The API is mocked so these tests don't depend on what's in DynamoDB.
 */

const RUNS_API = /lambda-url\.[a-z0-9-]+\.on\.aws/;

type Run = {
  startTime: string;
  status: 'passed' | 'failed';
  total: number;
  passed: number;
  failed: number;
  flaky: number;
  durationMs: number;
  failedTests: string[];
  commitSha: string;
  buildUrl: string;
};

function makeRun(overrides: Partial<Run> = {}): Run {
  return {
    startTime: '2026-12-02T03:00:00.000Z',
    status: 'passed',
    total: 24,
    passed: 24,
    failed: 0,
    flaky: 0,
    durationMs: 95_000,
    failedTests: [],
    commitSha: 'a2733aa61eed823029cdaefc7b2ede57472bd03a',
    buildUrl: 'https://app.circleci.com/jobs/example/1',
    ...overrides,
  };
}

/** Serve canned runs for each run type; returns the list of types requested. */
async function mockRunsApi(page: Page, runsByType: Record<string, Run[]>, status = 200) {
  const requestedTypes: string[] = [];
  await page.route(RUNS_API, async route => {
    const type = new URL(route.request().url()).searchParams.get('type') ?? 'nightly';
    requestedTypes.push(type);
    await route.fulfill({
      status,
      contentType: 'application/json',
      // The test page loads from file://, so allow any origin
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: status === 200 ? JSON.stringify({ type, runs: runsByType[type] ?? [] }) : '{"error":"boom"}',
    });
  });
  return requestedTypes;
}

test.describe('Live Test Runs', () => {
  let dashboard: DashboardPage;

  test.beforeEach(async ({ page }) => {
    dashboard = new DashboardPage(page);
  });

  test('should show the latest nightly run and its history', async ({ page }) => {
    await mockRunsApi(page, {
      // API returns newest first
      nightly: [
        makeRun({ startTime: '2026-12-03T03:00:00.000Z' }),
        makeRun({ startTime: '2026-12-02T03:00:00.000Z', status: 'failed', passed: 23, failed: 1 }),
        makeRun({ startTime: '2026-12-01T03:00:00.000Z' }),
      ],
    });
    await dashboard.goto();

    await expect(dashboard.liveNightlyTab).toHaveAttribute('aria-selected', 'true');
    await expect(dashboard.liveDescription).toContainText('against the live eggbuilds.com');
    await expect(dashboard.liveLatest).toContainText('Latest run passed');
    await expect(dashboard.liveLatest).toContainText('24/24');
    await expect(dashboard.liveLatest.locator('a', { hasText: 'a2733aa' })).toBeVisible();

    await expect(dashboard.liveRunEggs).toHaveCount(3);
    await expect(dashboard.liveTimelineBars).toHaveCount(3);

    // History reads oldest → newest, so the failed run is in the middle
    await expect(dashboard.liveRunEggs.nth(1)).toHaveClass(/failed/);
    await expect(dashboard.liveRunEggs.nth(2)).toHaveClass(/passed/);
  });

  test('should list failing tests when the latest run failed', async ({ page }) => {
    await mockRunsApi(page, {
      nightly: [makeRun({
        status: 'failed',
        passed: 22,
        failed: 2,
        failedTests: ['Filters › should filter results by status', 'Stats › should update stats'],
      })],
    });
    await dashboard.goto();

    await expect(dashboard.liveLatest).toContainText('Latest run failed');
    await expect(dashboard.liveLatest).toContainText('22/24');
    await expect(dashboard.liveLatest.locator('.live-failures li')).toHaveCount(2);
    await expect(dashboard.liveLatest).toContainText('Filters › should filter results by status');
  });

  test('should switch to push runs', async ({ page }) => {
    const requestedTypes = await mockRunsApi(page, {
      nightly: [makeRun()],
      push: [makeRun({ passed: 20, total: 20 }), makeRun()],
    });
    await dashboard.goto();
    await expect(dashboard.liveRunEggs).toHaveCount(1);

    await dashboard.livePushTab.click();

    await expect(dashboard.livePushTab).toHaveAttribute('aria-selected', 'true');
    await expect(dashboard.liveNightlyTab).toHaveAttribute('aria-selected', 'false');
    await expect(dashboard.liveDescription).toContainText('Every push to GitHub');
    await expect(dashboard.liveLatest).toContainText('20/20');
    await expect(dashboard.liveRunEggs).toHaveCount(2);
    expect(requestedTypes).toEqual(['nightly', 'push']);
  });

  test('should show a message when there are no runs yet', async ({ page }) => {
    await mockRunsApi(page, { nightly: [] });
    await dashboard.goto();

    await expect(dashboard.liveLatest).toContainText('No nightly runs yet');
    await expect(dashboard.liveRunEggs).toHaveCount(0);
  });

  test('should show an error when the API fails', async ({ page }) => {
    await mockRunsApi(page, {}, 500);
    await dashboard.goto();

    await expect(dashboard.liveLatest.locator('.live-message.error')).toContainText("Couldn't load test runs");
    await expect(dashboard.liveRunEggs).toHaveCount(0);
  });

  test('should not render HTML from run data', async ({ page }) => {
    await mockRunsApi(page, {
      nightly: [makeRun({
        status: 'failed',
        failedTests: ['<img src=x onerror="window.__xss = true">'],
        buildUrl: 'javascript:alert(1)',
      })],
    });
    await dashboard.goto();

    await expect(dashboard.liveLatest.locator('.live-failures li')).toHaveText('<img src=x onerror="window.__xss = true">');
    expect(await page.evaluate(() => (window as unknown as { __xss?: boolean }).__xss)).toBeUndefined();
    // A non-https build URL is dropped rather than linked
    await expect(dashboard.liveLatest.locator('a', { hasText: 'CircleCI build' })).toHaveCount(0);
  });
});
