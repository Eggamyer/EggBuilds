import { test, expect } from '@playwright/test';
import { DashboardPage } from './pages/dashboard.page';

/**
 * About & Site Tests
 * Portfolio content (about, links, how the site is tested), link-preview
 * metadata, and the custom 404 page.
 */

const LINKEDIN = 'https://www.linkedin.com/in/willegg/';
const GITHUB = 'https://github.com/Eggamyer/Javascript-Projects';

test.describe('About', () => {
  let dashboard: DashboardPage;

  test.beforeEach(async ({ page }) => {
    dashboard = new DashboardPage(page);
    await dashboard.goto();
  });

  test('should introduce Will with a photo, name and role', async ({ page }) => {
    const photo = dashboard.aboutSection.getByRole('img', { name: 'Portrait of Will Egg' });
    await expect(photo).toBeVisible();
    // The image actually loaded (naturalWidth is 0 for a broken image)
    expect(await photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);

    await expect(dashboard.aboutSection.getByRole('heading', { name: 'Will Egg' })).toBeVisible();
    await expect(dashboard.aboutSection).toContainText('Staff QA Engineer');
  });

  test('should link to LinkedIn and GitHub in a new tab', async () => {
    for (const [name, href] of [['LinkedIn', LINKEDIN], ['View the code on GitHub', GITHUB]]) {
      const link = dashboard.aboutSection.getByRole('link', { name });
      await expect(link).toHaveAttribute('href', href);
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', /noopener/);
    }
  });

  test('should repeat the links in the footer', async () => {
    await expect(dashboard.footer.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', LINKEDIN);
    await expect(dashboard.footer.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', GITHUB);
  });
});

test.describe('How This Site Is Tested', () => {
  test('should show each pipeline step in order and link to the README', async ({ page }) => {
    const dashboard = new DashboardPage(page);
    await dashboard.goto();

    await expect(dashboard.pipelineSteps.locator('strong')).toHaveText([
      'Push or nightly',
      'CircleCI + Playwright',
      'Claude triage',
      'AWS DynamoDB',
      'This dashboard',
    ]);
    await expect(dashboard.pipelineSection.getByRole('link', { name: /full write-up/ }))
      .toHaveAttribute('href', `${GITHUB}#readme`);
  });
});

test.describe('Page metadata', () => {
  test('should have a favicon and link-preview tags', async ({ page }) => {
    await page.goto('index.html');

    await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', 'favicon.svg');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://eggbuilds.com/');
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /Will Egg/);
    // Link previews need an absolute image URL
    await expect(page.locator('meta[property="og:image"]'))
      .toHaveAttribute('content', 'https://eggbuilds.com/Pictures/og-image.png');
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
  });
});

test.describe('404 page', () => {
  test('should explain the missing page and link home', async ({ page }) => {
    await page.goto('404.html');

    await expect(page).toHaveTitle(/Page Not Found/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('404');
    // Absolute path, so it works for a missing URL at any depth
    await expect(page.getByRole('link', { name: 'Back to the dashboard' })).toHaveAttribute('href', '/');
  });
});
