import { test, expect } from '@playwright/test';
import { DashboardPage, type SeedResult } from './pages/dashboard.page';

/**
 * Filter Tests
 * Environment and status filter options and behavior.
 *
 * Behavior tests start from fixed results (one passed and one cracked egg per
 * environment) rather than a random simulated run, so every filter is
 * exercised on every run and a broken filter always fails.
 */

const RESULTS: SeedResult[] = [
  { suite: 'Login Tests', environment: 'dev', status: 'passed' },
  { suite: 'API Tests', environment: 'dev', status: 'failed' },
  { suite: 'UI Component Tests', environment: 'staging', status: 'passed' },
  { suite: 'E2E Smoke Tests', environment: 'staging', status: 'failed' },
  { suite: 'Performance Tests', environment: 'prod', status: 'passed' },
  { suite: 'Security Tests', environment: 'prod', status: 'failed' },
];

test.describe('Filters', () => {
  let dashboard: DashboardPage;

  test.beforeEach(async ({ page }) => {
    dashboard = new DashboardPage(page);
  });

  test('should have environment filter options', async () => {
    await dashboard.gotoFresh();
    await expect(dashboard.filterEnvironment).toBeVisible();

    const options = await dashboard.filterEnvironment.locator('option').allTextContents();
    expect(options).toContain('All Environments');
    expect(options.some(opt => opt.includes('Dev Nest'))).toBeTruthy();
    expect(options.some(opt => opt.includes('Staging Nest'))).toBeTruthy();
    expect(options.some(opt => opt.includes('Production Nest'))).toBeTruthy();
  });

  test('should have status filter options', async () => {
    await dashboard.gotoFresh();
    await expect(dashboard.filterStatus).toBeVisible();

    const options = await dashboard.filterStatus.locator('option').allTextContents();
    expect(options).toContain('All Status');
    expect(options.some(opt => opt.includes('Passed'))).toBeTruthy();
    expect(options.some(opt => opt.includes('Failed'))).toBeTruthy();
  });

  test('should show all results with no filter', async () => {
    await dashboard.gotoWithResults(RESULTS);

    await expect(dashboard.resultCards).toHaveCount(6);
  });

  test('should filter results by environment', async () => {
    await dashboard.gotoWithResults(RESULTS);

    await dashboard.filterEnvironment.selectOption('dev');

    await expect(dashboard.resultCards).toHaveCount(2);
    await expect(dashboard.eggsInEnvironment('Dev Nest')).toHaveCount(2);
    await expect(dashboard.eggsInEnvironment('Staging Nest')).toHaveCount(0);
    await expect(dashboard.eggsInEnvironment('Production Nest')).toHaveCount(0);
  });

  test('should filter results by status', async () => {
    await dashboard.gotoWithResults(RESULTS);

    await dashboard.filterStatus.selectOption('passed');
    await expect(dashboard.resultCards).toHaveCount(3);
    await expect(dashboard.passedEggs).toHaveCount(3);
    await expect(dashboard.failedEggs).toHaveCount(0);

    await dashboard.filterStatus.selectOption('failed');
    await expect(dashboard.resultCards).toHaveCount(3);
    await expect(dashboard.failedEggs).toHaveCount(3);
    await expect(dashboard.passedEggs).toHaveCount(0);
  });

  test('should combine environment and status filters', async () => {
    await dashboard.gotoWithResults(RESULTS);

    await dashboard.filterEnvironment.selectOption('staging');
    await dashboard.filterStatus.selectOption('failed');

    await expect(dashboard.resultCards).toHaveCount(1);
    await expect(dashboard.resultCards).toContainText('E2E Smoke Tests');
  });

  test('should show the empty state when nothing matches', async () => {
    await dashboard.gotoWithResults(RESULTS.filter(r => r.status === 'passed'));

    await dashboard.filterStatus.selectOption('failed');

    await expect(dashboard.resultCards).toHaveCount(0);
    await expect(dashboard.resultsGrid).toContainText('No test results yet');
  });
});
