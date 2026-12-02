import { type Locator, type Page } from '@playwright/test';

/**
 * Page object for the EggBuilds dashboard.
 * Holds selectors and common actions shared across spec files.
 */
export class DashboardPage {
  readonly page: Page;

  // Header & layout
  readonly header: Locator;
  readonly logoIcon: Locator;
  readonly logoTitle: Locator;
  readonly statsSection: Locator;
  readonly statCards: Locator;
  readonly footer: Locator;

  // Incubator
  readonly incubateBtn: Locator;
  readonly incubatorStatus: Locator;
  readonly runningBadge: Locator;
  readonly runningEggs: Locator;
  readonly emptyState: Locator;

  // Results
  readonly totalTests: Locator;
  readonly resultsGrid: Locator;
  readonly eggIcons: Locator;
  readonly passedEggs: Locator;
  readonly failedEggs: Locator;

  // Filters
  readonly filterEnvironment: Locator;
  readonly filterStatus: Locator;

  constructor(page: Page) {
    this.page = page;

    this.header = page.locator('.header');
    this.logoIcon = page.locator('.logo-icon');
    this.logoTitle = page.locator('.logo h1');
    this.statsSection = page.locator('.stats-section');
    this.statCards = page.locator('.stat-card');
    this.footer = page.locator('.footer');

    this.incubateBtn = page.locator('#incubate-btn');
    this.incubatorStatus = page.locator('#incubator-status');
    this.runningBadge = page.locator('#running-badge');
    this.runningEggs = page.locator('.egg-card.running');
    this.emptyState = page.locator('.empty-state').first();

    this.totalTests = page.locator('#total-tests');
    this.resultsGrid = page.locator('#results-grid');
    this.eggIcons = page.locator('.egg-icon');
    this.passedEggs = page.locator('.egg-card.passed');
    this.failedEggs = page.locator('.egg-card.failed');

    this.filterEnvironment = page.locator('#filter-environment');
    this.filterStatus = page.locator('#filter-status');
  }

  async goto() {
    await this.page.goto('index.html');
  }

  /** Load the dashboard with no saved results in localStorage. */
  async gotoFresh() {
    await this.goto();
    await this.page.evaluate(() => localStorage.clear());
    await this.page.reload();
  }

  async incubate() {
    await this.incubateBtn.click();
  }

  /** Incubate a batch and wait for it to finish hatching. */
  async incubateAndWaitForHatch() {
    await this.incubate();
    // Simulated runs complete within 10 seconds
    await this.page.waitForTimeout(10000);
  }

  statLabel(text: string): Locator {
    return this.page.locator(`.stat-info h3:has-text("${text}")`);
  }

  sectionTitle(text: string): Locator {
    return this.page.locator(`.section-title:has-text("${text}")`);
  }

  techBadge(text: string): Locator {
    return this.page.locator(`.tech-badge:has-text("${text}")`);
  }

  eggsInEnvironment(envLabel: string): Locator {
    return this.page.locator(`.egg-env:has-text("${envLabel}")`);
  }
}
