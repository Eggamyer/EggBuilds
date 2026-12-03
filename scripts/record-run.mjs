// Records one Playwright run in DynamoDB.
//
// Reads the JSON report (test-results.json) and writes a single item:
//   pk = RUN#<type>   ("nightly" or "push")
//   sk = run start time (ISO 8601), so runs sort by time
//
// On CircleCI, credentials come from the job's OIDC token: the config writes
// $CIRCLE_OIDC_TOKEN to a file and sets AWS_ROLE_ARN and
// AWS_WEB_IDENTITY_TOKEN_FILE, which the AWS SDK picks up automatically.
//
// Usage: node scripts/record-run.mjs [--dry-run]
//   RUN_TYPE    nightly | push           (default: push)
//   TABLE_NAME  DynamoDB table           (default: eggbuilds-test-runs)
//   REPORT      path to the JSON report  (default: test-results.json)
//   TRIAGE      AI triage from triage-failures.mjs, stored if present (default: triage.json)
//   LIGHTHOUSE  scores from lighthouse.mjs, stored if present (default: lighthouse.json)

import { existsSync, readFileSync } from 'node:fs';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';

const dryRun = process.argv.includes('--dry-run');
const runType = process.env.RUN_TYPE || 'push';
const tableName = process.env.TABLE_NAME || 'eggbuilds-test-runs';
const reportPath = process.env.REPORT || 'test-results.json';
const triagePath = process.env.TRIAGE || 'triage.json';
const lighthousePath = process.env.LIGHTHOUSE || 'lighthouse.json';

// Keep items small: list at most this many failing/flaky test names
const MAX_LISTED_TESTS = 25;

if (!['nightly', 'push'].includes(runType)) {
  throw new Error(`RUN_TYPE must be "nightly" or "push", got "${runType}"`);
}

const report = JSON.parse(readFileSync(reportPath, 'utf8'));
const { stats } = report;

// Walk the nested suites and collect test names by outcome
const failed = [];
const flaky = [];
(function walk(suites, path) {
  for (const suite of suites ?? []) {
    const suitePath = suite.title ? [...path, suite.title] : path;
    for (const spec of suite.specs ?? []) {
      const name = [...suitePath, spec.title].join(' › ');
      for (const test of spec.tests ?? []) {
        if (test.status === 'unexpected') failed.push(name);
        if (test.status === 'flaky') flaky.push(name);
      }
    }
    walk(suite.suites, suitePath);
  }
})(report.suites, []);

// Flaky tests passed on retry, so they count as passed (and are listed
// separately); skipped tests didn't run, so they're left out of the total
const passed = stats.expected + stats.flaky;
const total = stats.expected + stats.unexpected + stats.flaky;

const item = {
  pk: `RUN#${runType}`,
  sk: stats.startTime,
  runType,
  status: stats.unexpected > 0 ? 'failed' : 'passed',
  total,
  passed,
  failed: stats.unexpected,
  flaky: stats.flaky,
  skipped: stats.skipped,
  durationMs: Math.round(stats.duration),
  failedTests: failed.slice(0, MAX_LISTED_TESTS),
  flakyTests: flaky.slice(0, MAX_LISTED_TESTS),
  baseUrl: process.env.BASE_URL ?? null,
  commitSha: process.env.CIRCLE_SHA1 ?? null,
  branch: process.env.CIRCLE_BRANCH ?? null,
  buildUrl: process.env.CIRCLE_BUILD_URL ?? null,
  pipelineId: process.env.CIRCLE_PIPELINE_ID ?? null,
  // Only written when a nightly run failed and triage succeeded
  triage: existsSync(triagePath) ? JSON.parse(readFileSync(triagePath, 'utf8')) : null,
  // Only written on nightly runs, which audit the live site
  lighthouse: existsSync(lighthousePath) ? JSON.parse(readFileSync(lighthousePath, 'utf8')) : null,
};

if (dryRun) {
  console.log(JSON.stringify(item, null, 2));
  process.exit(0);
}

const client = DynamoDBDocumentClient.from(new DynamoDBClient({}));
await client.send(new PutCommand({ TableName: tableName, Item: item }));

console.log(
  `Recorded ${item.pk} ${item.sk}: ${item.status} ` +
  `(${passed}/${total} passed, ${item.failed} failed, ${item.flaky} flaky)`
);
