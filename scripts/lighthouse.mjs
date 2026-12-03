// Runs a Lighthouse audit and saves the four category scores.
//
// Writes lighthouse.json ({ url, fetchTime, formFactor, scores }) for
// record-run.mjs to store with the run, plus the full HTML/JSON reports in
// lighthouse-report/ for the CircleCI artifacts.
//
// Record only: scores never fail the build. Any problem logs a message and
// exits 0 without writing lighthouse.json.
//
// Usage: node scripts/lighthouse.mjs [url]
//   url defaults to BASE_URL, then https://eggbuilds.com/
// Uses Playwright's Chromium, so no separate browser install is needed.

import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { launch } from 'chrome-launcher';
import lighthouse from 'lighthouse';

const url = process.argv[2] || process.env.BASE_URL || 'https://eggbuilds.com/';
const REPORT_DIR = 'lighthouse-report';
const CATEGORIES = { performance: 'performance', accessibility: 'accessibility', 'best-practices': 'bestPractices', seo: 'seo' };

if (!url.startsWith('http')) {
  console.log(`Lighthouse skipped: ${url} isn't a website (audits need http/https)`);
  process.exit(0);
}

let chrome;
try {
  chrome = await launch({
    chromePath: chromium.executablePath(),
    chromeFlags: ['--headless=new', '--no-sandbox', '--disable-gpu'],
  });

  // Default config: mobile emulation with simulated throttling, the same
  // setup PageSpeed Insights uses
  const result = await lighthouse(url, {
    port: chrome.port,
    output: ['json', 'html'],
    logLevel: 'error',
    onlyCategories: Object.keys(CATEGORIES),
  });

  const { lhr, report } = result;
  if (lhr.runtimeError) throw new Error(`${lhr.runtimeError.code}: ${lhr.runtimeError.message}`);

  mkdirSync(REPORT_DIR, { recursive: true });
  writeFileSync(`${REPORT_DIR}/report.json`, report[0]);
  writeFileSync(`${REPORT_DIR}/report.html`, report[1]);

  // Category scores are 0-1 (or null if a category couldn't be scored)
  const scores = Object.fromEntries(
    Object.entries(CATEGORIES).map(([id, key]) => {
      const score = lhr.categories[id]?.score;
      return [key, typeof score === 'number' ? Math.round(score * 100) : null];
    })
  );

  writeFileSync('lighthouse.json', JSON.stringify({
    url: lhr.finalDisplayedUrl,
    fetchTime: lhr.fetchTime,
    formFactor: lhr.configSettings.formFactor,
    scores,
  }, null, 2));

  console.log(`Lighthouse (${lhr.configSettings.formFactor}) ${lhr.finalDisplayedUrl}: ` +
    Object.entries(scores).map(([k, v]) => `${k} ${v ?? 'n/a'}`).join(', '));
} catch (error) {
  console.log(`Lighthouse skipped: ${error.message}`);
} finally {
  await chrome?.kill();
}
