import { test, expect } from '@playwright/test';
import { DashboardPage } from './pages/dashboard.page';

/**
 * Responsive Tests
 * Layout at mobile and tablet widths
 */

test.describe('Responsive', () => {
  let dashboard: DashboardPage;

  test.beforeEach(async ({ page }) => {
    dashboard = new DashboardPage(page);
    await dashboard.goto();
  });

  test('should be responsive at mobile width', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    // All main sections should still be visible
    await expect(dashboard.header).toBeVisible();
    await expect(dashboard.statsSection).toBeVisible();
    await expect(dashboard.incubateBtn).toBeVisible();
    await expect(dashboard.footer).toBeVisible();

    // Logo should still be readable
    await expect(dashboard.logoTitle).toBeVisible();
  });

  test('should be responsive at tablet width', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });

    await expect(dashboard.statCards).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      await expect(dashboard.statCards.nth(i)).toBeVisible();
    }
  });
});
