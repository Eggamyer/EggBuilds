import { expect, type Locator, type Page } from '@playwright/test';

/** A completed demo result, as app.js stores it in localStorage. */
export type SeedResult = {
  suite: string;
  environment: 'dev' | 'staging' | 'prod';
  status: 'passed' | 'failed';
};

/**
 * Page object for the EggBuilds dashboard.
 * Holds selectors and common actions shared across spec files.
 */
export class DashboardPage {
  readonly page: Page;

  // Portfolio sections
  readonly aboutSection: Locator;
  readonly pipelineSection: Locator;
  readonly pipelineSteps: Locator;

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
  readonly resultCards: Locator;
  readonly eggIcons: Locator;
  readonly passedEggs: Locator;
  readonly failedEggs: Locator;

  // Filters
  readonly filterEnvironment: Locator;
  readonly filterStatus: Locator;

  // Live test runs (real CI data)
  readonly liveSection: Locator;
  readonly liveDescription: Locator;
  readonly liveLatest: Locator;
  readonly liveRunEggs: Locator;
  readonly liveTimelineBars: Locator;
  readonly liveNightlyTab: Locator;
  readonly livePushTab: Locator;

  constructor(page: Page) {
    this.page = page;

    this.aboutSection = page.locator('#about');
    this.pipelineSection = page.locator('#how-it-works');
    this.pipelineSteps = page.locator('#how-it-works .pipeline-step');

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
    this.resultCards = this.resultsGrid.locator('.egg-card');
    this.eggIcons = page.locator('.egg-icon');
    this.passedEggs = page.locator('.egg-card.passed');
    this.failedEggs = page.locator('.egg-card.failed');

    this.filterEnvironment = page.locator('#filter-environment');
    this.filterStatus = page.locator('#filter-status');

    this.liveSection = page.locator('#live-section');
    this.liveDescription = page.locator('#live-description');
    this.liveLatest = page.locator('#live-latest');
    this.liveRunEggs = page.locator('#live-history .run-egg');
    this.liveTimelineBars = page.locator('#live-timeline .timeline-bar');
    this.liveNightlyTab = page.locator('#live-tab-nightly');
    this.livePushTab = page.locator('#live-tab-push');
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

  /**
   * Load the dashboard with these results already in Recent Hatches, the way
   * app.js saves them. Gives tests fixed data instead of random simulated runs.
   */
  async gotoWithResults(results: SeedResult[]) {
    await this.goto();
    await this.page.evaluate(saved => {
      localStorage.clear();
      localStorage.setItem('eggbuilds-results', JSON.stringify(saved));
    }, results.map((r, i) => ({ id: `seed-${i}`, duration: 3, startTime: new Date(0).toISOString(), ...r })));
    await this.page.reload();
  }

  async incubate() {
    await this.incubateBtn.click();
  }

  /** Incubate a batch and wait for it to finish hatching. */
  async incubateAndWaitForHatch() {
    await this.incubate();
    // A batch is 3-6 eggs hatched one after another at 2-5s each (up to 30s);
    // the button re-enables once the whole batch is done
    await expect(this.incubateBtn).toBeDisabled();
    await expect(this.incubateBtn).toBeEnabled({ timeout: 40_000 });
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

  /** Hatched eggs in Recent Hatches for an environment (filters apply only there). */
  eggsInEnvironment(envLabel: string): Locator {
    return this.resultsGrid.locator(`.egg-env:has-text("${envLabel}")`);
  }
}
