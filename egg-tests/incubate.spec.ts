import { test, expect } from '@playwright/test';
import { DashboardPage } from './pages/dashboard.page';

/**
 * Incubate Tests
 * Starting a run, running eggs, and hatched results
 */

test.describe('Incubate', () => {
  let dashboard: DashboardPage;

  test.beforeEach(async ({ page }) => {
    dashboard = new DashboardPage(page);
    await dashboard.gotoFresh();
  });

  test('should have incubate button', async () => {
    await expect(dashboard.incubateBtn).toBeVisible();
    await expect(dashboard.incubateBtn).toContainText('Incubate New Tests');
  });

  test('should incubate new tests when button clicked', async () => {
    await expect(dashboard.incubatorStatus).toContainText('Ready to incubate');

    await dashboard.incubate();

    // Button should be disabled during incubation
    await expect(dashboard.incubateBtn).toBeDisabled();
    await expect(dashboard.incubatorStatus).toContainText('Incubating tests');
    await expect(dashboard.runningBadge).toBeVisible();
  });

  // A batch is 3-6 eggs, all shown as running the moment Incubate is clicked,
  // and none can finish in under 2 seconds, so these checks are deterministic

  test('should show running eggs in active incubator', async () => {
    await dashboard.incubate();

    await expect(dashboard.runningEggs.first()).toBeVisible();
    expect(await dashboard.runningEggs.count()).toBeGreaterThanOrEqual(3);
    await expect(dashboard.runningEggs.locator('.egg-status').first()).toContainText('Running');
  });

  test('wobbling eggs during test execution', async () => {
    await dashboard.incubate();

    const runningEgg = dashboard.runningEggs.first();
    await expect(runningEgg).toBeVisible();
    await expect(runningEgg.locator('.egg-status')).toContainText('Running');
    await expect(runningEgg).toHaveCSS('animation-name', 'wobble');
  });

  test('should show completed eggs in recent hatches', async ({ page }) => {
    await dashboard.incubateAndWaitForHatch();

    await expect(dashboard.resultsGrid.locator('.egg-card').first()).toBeVisible();

    // Should have either passed or failed status
    await expect(page.locator('.egg-card.passed, .egg-card.failed').first()).toBeVisible();
  });
});
