import { test, expect } from '@playwright/test';
import { DashboardPage } from './pages/dashboard.page';

/**
 * Filter Tests
 * Environment and status filter options and behavior
 */

test.describe('Filters', () => {
  let dashboard: DashboardPage;

  test.beforeEach(async ({ page }) => {
    dashboard = new DashboardPage(page);
    await dashboard.gotoFresh();
  });

  test('should have environment filter options', async () => {
    await expect(dashboard.filterEnvironment).toBeVisible();

    const options = await dashboard.filterEnvironment.locator('option').allTextContents();
    expect(options).toContain('All Environments');
    expect(options.some(opt => opt.includes('Dev Nest'))).toBeTruthy();
    expect(options.some(opt => opt.includes('Staging Nest'))).toBeTruthy();
    expect(options.some(opt => opt.includes('Production Nest'))).toBeTruthy();
  });

  test('should have status filter options', async () => {
    await expect(dashboard.filterStatus).toBeVisible();

    const options = await dashboard.filterStatus.locator('option').allTextContents();
    expect(options).toContain('All Status');
    expect(options.some(opt => opt.includes('Passed'))).toBeTruthy();
    expect(options.some(opt => opt.includes('Failed'))).toBeTruthy();
  });

  test('should filter results by environment', async ({ page }) => {
    await dashboard.incubateAndWaitForHatch();

    await dashboard.filterEnvironment.selectOption('dev');
    await page.waitForTimeout(1500);

    // If dev eggs exist, staging eggs shouldn't be visible
    const devCount = await dashboard.eggsInEnvironment('Dev Nest').count();
    if (devCount > 0) {
      await expect(dashboard.eggsInEnvironment('Staging Nest')).toHaveCount(0);
    }
  });

  test('should filter results by status', async ({ page }) => {
    await dashboard.incubateAndWaitForHatch();

    await dashboard.filterStatus.selectOption('passed');
    await page.waitForTimeout(500);

    // If passed eggs exist, failed eggs shouldn't be visible
    const passedCount = await dashboard.passedEggs.count();
    if (passedCount > 0) {
      await expect(dashboard.failedEggs).toHaveCount(0);
    }
  });
});
