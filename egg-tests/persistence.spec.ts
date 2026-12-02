import { test, expect } from '@playwright/test';
import { DashboardPage } from './pages/dashboard.page';

/**
 * Persistence Tests
 * Results survive a page reload via localStorage
 */

test.describe('Persistence', () => {
  let dashboard: DashboardPage;

  test.beforeEach(async ({ page }) => {
    dashboard = new DashboardPage(page);
    await dashboard.gotoFresh();
  });

  test('should persist data in localStorage', async ({ page }) => {
    await dashboard.incubateAndWaitForHatch();

    const totalBefore = await dashboard.totalTests.textContent();

    await page.reload();

    const totalAfter = await dashboard.totalTests.textContent();
    expect(totalBefore).toBe(totalAfter);
  });
});
