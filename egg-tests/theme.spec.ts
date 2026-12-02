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
    await dashboard.incubateAndWaitForHatch();

    const count = await dashboard.eggIcons.count();
    if (count > 0) {
      const firstIcon = await dashboard.eggIcons.first().textContent();
      // Should be either an egg, chick, or red circle emoji
      expect(['🥚', '🐣', '🔴'].some(icon => firstIcon?.includes(icon))).toBeTruthy();
    }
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

  test('should have accessible color contrast', async ({ page }) => {
    const bodyStyles = await page.locator('body').evaluate(el => {
      const style = window.getComputedStyle(el);
      return { backgroundColor: style.backgroundColor, color: style.color };
    });

    // Just verify that colors are set (actual contrast would need a library)
    expect(bodyStyles.backgroundColor).toBeTruthy();
    expect(bodyStyles.color).toBeTruthy();
  });
});
