import { test, expect } from '@playwright/test';
import { DashboardPage } from './pages/dashboard.page';

/**
 * Layout Tests
 * Page title, stat cards, section titles, empty state and footer
 */

test.describe('Layout', () => {
  let dashboard: DashboardPage;

  test.beforeEach(async ({ page }) => {
    dashboard = new DashboardPage(page);
    await dashboard.goto();
  });

  test('should load dashboard with correct title', async ({ page }) => {
    await expect(page).toHaveTitle(/EggBuilds.*Automation Metrics Dashboard/);

    // Verify header is present
    await expect(page.locator('h1:has-text("EggBuilds")')).toBeVisible();
  });

  test('should display all stat cards', async () => {
    await expect(dashboard.statCards).toHaveCount(4);

    // Verify stat card labels
    await expect(dashboard.statLabel('Total Tests')).toBeVisible();
    await expect(dashboard.statLabel('Passed')).toBeVisible();
    await expect(dashboard.statLabel('Failed')).toBeVisible();
    await expect(dashboard.statLabel('Pass Rate')).toBeVisible();
  });

  test('should display proper section titles with icons', async () => {
    const activeTitle = dashboard.sectionTitle('Active Incubator');
    await expect(activeTitle).toBeVisible();
    await expect(activeTitle.locator('.title-icon')).toContainText('🔥');

    const recentTitle = dashboard.sectionTitle('Recent Hatches');
    await expect(recentTitle).toBeVisible();
    await expect(recentTitle.locator('.title-icon')).toContainText('🐔');
  });

  test('should show empty state when no tests run', async () => {
    await dashboard.gotoFresh();

    await expect(dashboard.emptyState).toBeVisible();
    await expect(dashboard.emptyState).toContainText('No tests currently running');
  });

  test('should display footer with tech stack', async ({ page }) => {
    await expect(page.locator('text=Built by')).toBeVisible();
    await expect(page.locator('text=Will Egg')).toBeVisible();

    for (const tech of ['GitHub', 'CircleCI', 'AWS', 'TypeScript', 'Playwright']) {
      await expect(dashboard.techBadge(tech)).toBeVisible();
    }
  });
});
