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

  test('should show running eggs in active incubator', async ({ page }) => {
    await dashboard.incubate();

    // Wait a bit for eggs to appear
    await page.waitForTimeout(500);

    await expect(dashboard.runningEggs.first()).toBeVisible();

    const runningCount = await page.locator('.egg-status:has-text("Running")').count();
    expect(runningCount).toBeGreaterThan(0);
  });

  test('wobbling eggs during test execution', async ({ page }) => {
    await dashboard.incubate();

    // Wait a bit for eggs to appear
    await page.waitForTimeout(1000);

    const runningEgg = dashboard.runningEggs.first();
    if (await runningEgg.count() > 0) {
      await expect(runningEgg).toBeVisible();
      await expect(runningEgg.locator('.egg-status')).toContainText('Running');
    }
  });

  test('should show completed eggs in recent hatches', async ({ page }) => {
    await dashboard.incubateAndWaitForHatch();

    await expect(dashboard.resultsGrid.locator('.egg-card').first()).toBeVisible();

    // Should have either passed or failed status
    await expect(page.locator('.egg-card.passed, .egg-card.failed').first()).toBeVisible();
  });
});
