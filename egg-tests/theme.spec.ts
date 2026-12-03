import { test, expect } from '@playwright/test';
import { DashboardPage } from './pages/dashboard.page';

/**
 * Theme Tests
 * Egg theme colors, icons, hover effects and animations
 */

test.describe('Theme', () => {
  let dashboard: DashboardPage;

  test.beforeEach(async ({ page }) => {
    dashboard = new DashboardPage(page);
    await dashboard.goto();
  });

  test('should display chicken logo with animation', async () => {
    await expect(dashboard.logoIcon).toBeVisible();
    await expect(dashboard.logoIcon).toContainText('🐔');

    const hasAnimation = await dashboard.logoIcon.evaluate(el =>
      window.getComputedStyle(el).animationName !== 'none'
    );
    expect(hasAnimation).toBeTruthy();
  });

  test('should have proper egg theme colors', async () => {
    await expect(dashboard.header).toBeVisible();

    const background = await dashboard.header.evaluate(el =>
      window.getComputedStyle(el).background
    );
    expect(background).toContain('gradient');
  });

  test('should display egg icons in results', async () => {
    // Seeded results: a hatched chick for a pass, a red crack for a failure
    await dashboard.gotoWithResults([
      { suite: 'Login Tests', environment: 'dev', status: 'passed' },
      { suite: 'API Tests', environment: 'prod', status: 'failed' },
    ]);

    const icons = dashboard.resultsGrid.locator('.egg-icon');
    await expect(icons).toHaveText(['🐣', '🔴']);
  });

  test('should show hover effects on cards', async ({ page }) => {
    const statCard = dashboard.statCards.first();
    await expect(statCard).toBeVisible();

    const initialShadow = await statCard.evaluate(el => window.getComputedStyle(el).boxShadow);

    await statCard.hover();
    // Wait for transition
    await page.waitForTimeout(500);

    const hoverShadow = await statCard.evaluate(el => window.getComputedStyle(el).boxShadow);
    expect(hoverShadow).not.toBe(initialShadow);
  });

  test('should have smooth animations', async () => {
    const btnIcon = dashboard.incubateBtn.locator('.btn-icon');
    const hasAnimation = await btnIcon.evaluate(el =>
      window.getComputedStyle(el).animationName !== 'none'
    );
    expect(hasAnimation).toBeTruthy();
  });
});

// Color contrast is checked for real by axe-core in accessibility.spec.ts
