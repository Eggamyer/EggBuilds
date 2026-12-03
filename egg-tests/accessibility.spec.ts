import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { DashboardPage } from './pages/dashboard.page';

/**
 * Accessibility Tests
 * Automated WCAG 2.1 A/AA scans with axe-core, in each state the page can be in.
 * Automated scans catch roughly a third of WCAG issues; they complement,
 * not replace, manual keyboard and screen reader checks.
 */

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

/** Mock the run history API with one failed run, so failure details render too. */
async function mockRunsApi(page: Page) {
  await page.route(/lambda-url\.[a-z0-9-]+\.on\.aws/, route => route.fulfill({
    contentType: 'application/json',
    headers: { 'Access-Control-Allow-Origin': '*' },
    body: JSON.stringify({
      type: 'nightly',
      runs: [{
        startTime: '2026-12-03T03:05:54.662Z',
        status: 'failed',
        total: 30,
        passed: 29,
        failed: 1,
        flaky: 0,
        durationMs: 116_000,
        failedTests: ['Filters › should filter results by status', 'Stats › should update stats', 'Layout › title'],
        commitSha: '8b91aca61eed823029cdaefc7b2ede57472bd03a',
        buildUrl: 'https://app.circleci.com/jobs/example/1',
        // Lighthouse scores in every color band, so they're scanned too
        lighthouse: { formFactor: 'mobile', scores: { performance: 72, accessibility: 100, bestPractices: 96, seo: 45 } },
        // One of each triage badge, so their colors are contrast-checked too
        triage: {
          summary: 'Example triage summary.',
          failures: [
            { test: 'Filters › should filter results by status', category: 'app_bug', confidence: 'high', rootCause: 'Example.', suggestedFix: 'Example.' },
            { test: 'Stats › should update stats', category: 'flaky', confidence: 'medium', rootCause: 'Example.', suggestedFix: 'Example.' },
            { test: 'Layout › title', category: 'test_bug', confidence: 'low', rootCause: 'Example.', suggestedFix: 'Example.' },
          ],
        },
      }],
    }),
  }));
}

async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();

  // Readable summary in the failure message: rule, impact and offending elements
  const summary = results.violations.map(v =>
    `[${v.impact}] ${v.id}: ${v.help}\n` +
    v.nodes.map(n => `    ${n.target.join(' ')}`).join('\n')
  );
  expect(summary, 'axe found WCAG violations').toEqual([]);
}

test.describe('Accessibility', () => {
  let dashboard: DashboardPage;

  test.beforeEach(async ({ page }) => {
    dashboard = new DashboardPage(page);
    await mockRunsApi(page);
    await dashboard.gotoFresh();
    await expect(dashboard.liveRunEggs).toHaveCount(1);
  });

  test('should have no WCAG violations on load', async ({ page }) => {
    await expectNoViolations(page);
  });

  test('should have no WCAG violations after a demo run', async ({ page }) => {
    await dashboard.incubateAndWaitForHatch();
    await expectNoViolations(page);
  });

  test('should have no WCAG violations at mobile width', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await expectNoViolations(page);
  });

  test('should label the filter dropdowns', async () => {
    await expect(dashboard.filterEnvironment).toHaveAccessibleName('Filter by environment');
    await expect(dashboard.filterStatus).toHaveAccessibleName('Filter by status');
  });
});
