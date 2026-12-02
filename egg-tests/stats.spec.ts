import { test, expect } from '@playwright/test';
import { DashboardPage } from './pages/dashboard.page';

/**
 * Stats Tests
 * Stat counters update after a run completes
 */

test.describe('Stats', () => {
  let dashboard: DashboardPage;

  test.beforeEach(async ({ page }) => {
    dashboard = new DashboardPage(page);
    await dashboard.gotoFresh();
  });

  test('should update stats after tests complete', async () => {
    const initialTotal = await dashboard.totalTests.textContent();

    await dashboard.incubateAndWaitForHatch();

    const newTotal = await dashboard.totalTests.textContent();
    expect(parseInt(newTotal || '0')).toBeGreaterThan(parseInt(initialTotal || '0'));
  });
});
