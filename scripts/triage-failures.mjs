// AI triage for failed Playwright runs.
//
// Reads the JSON report (test-results.json), gathers each failing test's
// errors, retries and page snapshot plus the relevant source files, and asks
// Claude to classify every failure as flaky / app_bug / test_bug with a short
// root cause. The result is written to triage.json, which record-run.mjs
// stores with the run in DynamoDB.
//
// Best effort by design: any problem (no failures, no API key, API error,
// refusal) logs a message and exits 0 without writing triage.json, so triage
// can never fail the build or block recording the run.
//
// Usage: node scripts/triage-failures.mjs [--dry-run]
//   --dry-run   print the prompt instead of calling the API
//   REPORT      path to the JSON report (default: test-results.json)
//   OUTPUT      where to write the triage (default: triage.json)
//
// Credentials: in CircleCI, no API key is stored. The job sets the
// ANTHROPIC_FEDERATION_RULE_ID / _ORGANIZATION_ID / _SERVICE_ACCOUNT_ID /
// _WORKSPACE_ID / _IDENTITY_TOKEN_FILE variables, and the SDK exchanges
// CircleCI's OIDC token for a short-lived Anthropic token (workload identity
// federation). Locally, ANTHROPIC_API_KEY works too.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import Anthropic from '@anthropic-ai/sdk';

const dryRun = process.argv.includes('--dry-run');
const reportPath = process.env.REPORT || 'test-results.json';
const outputPath = process.env.OUTPUT || 'triage.json';

const MODEL = 'claude-opus-5-5';
const MAX_FAILURES = 25; // matches the failedTests cap in record-run.mjs
const CATEGORIES = ['flaky', 'app_bug', 'test_bug'];

// Source files that give Claude the app and test context it needs
const CONTEXT_FILES = ['index.html', 'app.js', 'egg-tests/pages/dashboard.page.ts'];

const stripAnsi = text => text.replace(/\u001b\[[0-9;]*m/g, '');

function skip(reason) {
  console.log(`Triage skipped: ${reason}`);
  process.exit(0);
}

// API key locally, or workload identity federation in CircleCI
function hasCredentials() {
  const federation = ['ANTHROPIC_FEDERATION_RULE_ID', 'ANTHROPIC_ORGANIZATION_ID', 'ANTHROPIC_SERVICE_ACCOUNT_ID']
    .every(name => process.env[name]) &&
    Boolean(process.env.ANTHROPIC_IDENTITY_TOKEN_FILE || process.env.ANTHROPIC_IDENTITY_TOKEN);
  return Boolean(process.env.ANTHROPIC_API_KEY) || federation;
}

// --- Collect failures from the report ------------------------------------------

if (!existsSync(reportPath)) skip(`no report at ${reportPath}`);
const report = JSON.parse(readFileSync(reportPath, 'utf8'));

if (report.stats.unexpected === 0) {
  // Nothing to triage. Still confirm the credentials work (looking up a model
  // is free), so a broken federation setup shows up before a failure needs it.
  if (!dryRun && hasCredentials()) {
    try {
      const model = await new Anthropic().models.retrieve(MODEL);
      console.log(`Anthropic credentials OK (${model.id} available)`);
    } catch (error) {
      console.log(`Anthropic credential check failed: ${error.message}`);
    }
  }
  skip('no failed tests');
}

const failures = [];
(function walk(suites, path) {
  for (const suite of suites ?? []) {
    const suitePath = suite.title ? [...path, suite.title] : path;
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests ?? []) {
        if (test.status !== 'unexpected') continue;
        failures.push({
          name: [...suitePath, spec.title].join(' › '),
          file: spec.file,
          line: spec.line,
          attempts: test.results.map((result, i) => ({
            attempt: i + 1,
            status: result.status,
            durationMs: result.duration,
            errors: (result.errors ?? []).map(e => stripAnsi(e.message ?? e.value ?? '')),
            pageSnapshot: pageSnapshotFrom(readAttachment(result, 'error-context')),
          })),
        });
      }
    }
    walk(suite.suites, suitePath);
  }
})(report.suites, []);

function readAttachment(result, name) {
  const attachment = (result.attachments ?? []).find(a => a.name === name && a.path);
  if (!attachment || !existsSync(attachment.path)) return null;
  return readFileSync(attachment.path, 'utf8');
}

// error-context.md also carries Playwright's own instructions for an AI
// assistant and a copy of the test source; keep only the page snapshot
function pageSnapshotFrom(errorContext) {
  if (!errorContext) return null;
  const match = errorContext.match(/# Page snapshot\s*([\s\S]*?)(?=\n# |$)/);
  return match ? match[1].trim() : null;
}

const flakyNames = [];
(function walkFlaky(suites, path) {
  for (const suite of suites ?? []) {
    const suitePath = suite.title ? [...path, suite.title] : path;
    for (const spec of suite.specs ?? []) {
      if (spec.tests?.some(t => t.status === 'flaky')) flakyNames.push([...suitePath, spec.title].join(' › '));
    }
    walkFlaky(suite.suites, suitePath);
  }
})(report.suites, []);

if (failures.length === 0) skip('report lists failures but none were found in suites');
const listed = failures.slice(0, MAX_FAILURES);

// --- Build the prompt -------------------------------------------------------------

const testDir = report.config?.rootDir ?? 'egg-tests';
const specFiles = [...new Set(listed.map(f => join(testDir, f.file)))];
const sources = [...CONTEXT_FILES, ...specFiles]
  .filter(path => existsSync(path))
  .map(path => `<file path="${relative('.', path).replace(/\\/g, '/')}">\n${readFileSync(path, 'utf8')}\n</file>`)
  .join('\n\n');

const failureDetails = listed.map(f => JSON.stringify(f, null, 2)).join('\n\n');

const system = `You triage failed end-to-end tests for EggBuilds, a static portfolio dashboard (HTML, CSS, vanilla JavaScript) tested with Playwright.

For each failing test, decide the most likely category:
- flaky: the test or app is nondeterministic (timing, animation, random simulated results, network) and the failure would likely not reproduce on a rerun. A failure on one attempt and a pass on retry is strong evidence, but these tests failed on every attempt.
- app_bug: the application behaves incorrectly and the test's expectation is right.
- test_bug: the application is fine but the test is wrong: a stale selector, wrong assumption, or broken setup.

Ground every conclusion in the errors, page snapshots and source provided. When the evidence is thin, say so and use low confidence rather than guessing. Keep rootCause and suggestedFix to one or two sentences each, written for the engineer who will fix it.`;

const user = `Run context:
- Site under test: ${process.env.BASE_URL ?? 'unknown'}
- Commit: ${process.env.CIRCLE_SHA1 ?? 'unknown'}
- ${report.stats.unexpected} failed, ${report.stats.flaky} flaky (passed on retry), ${report.stats.expected} passed${failures.length > listed.length ? `\n- Only the first ${listed.length} of ${failures.length} failures are included below.` : ''}${flakyNames.length ? `\n- Tests that were flaky in this run (failed, then passed on retry): ${[...new Set(flakyNames)].join('; ')}` : ''}

<failures>
${failureDetails}
</failures>

<source>
${sources}
</source>

Classify each failure listed in <failures>, using its exact name, and give an overall summary of the run in one or two sentences.`;

if (dryRun) {
  console.log(`--- system ---\n${system}\n\n--- user ---\n${user}`);
  process.exit(0);
}

if (!hasCredentials()) {
  skip('no Anthropic credentials (set ANTHROPIC_API_KEY, or the workload identity federation variables)');
}

// --- Call Claude --------------------------------------------------------------------

const triageSchema = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    failures: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          test: { type: 'string' },
          category: { type: 'string', enum: CATEGORIES },
          confidence: { type: 'string', enum: ['low', 'medium', 'high'] },
          rootCause: { type: 'string' },
          suggestedFix: { type: 'string' },
        },
        required: ['test', 'category', 'confidence', 'rootCause', 'suggestedFix'],
        additionalProperties: false,
      },
    },
  },
  required: ['summary', 'failures'],
  additionalProperties: false,
};

let response;
try {
  const client = new Anthropic();
  response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    // If a safety classifier declines (a false positive is possible on stack
    // traces), the API re-runs the request on Anthropic's recommended fallback model
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: {
      effort: 'high',
      format: { type: 'json_schema', schema: triageSchema },
    },
    system,
    messages: [{ role: 'user', content: user }],
  });
} catch (error) {
  const detail = error instanceof Anthropic.APIError ? `API error ${error.status}: ${error.message}` : error.message;
  skip(detail);
}

if (response.stop_reason === 'refusal') skip(`request declined (${response.stop_details?.category ?? 'no category'})`);
if (response.stop_reason === 'max_tokens') skip('response hit max_tokens before finishing');

const text = response.content.find(block => block.type === 'text')?.text;
let triage;
try {
  triage = JSON.parse(text ?? '');
} catch {
  skip('response was not valid JSON');
}

// Structured outputs guarantee the shape; this guards against a bad SDK/API change
const valid = typeof triage?.summary === 'string' && Array.isArray(triage.failures) &&
  triage.failures.every(f => CATEGORIES.includes(f.category) && typeof f.test === 'string');
if (!valid) skip('response did not match the triage schema');

const result = {
  model: response.model,
  createdAt: new Date().toISOString(),
  summary: triage.summary,
  failures: triage.failures,
};
writeFileSync(outputPath, JSON.stringify(result, null, 2));

const counts = CATEGORIES.map(c => `${triage.failures.filter(f => f.category === c).length} ${c}`).join(', ');
console.log(`Triage written to ${outputPath} (${response.model}): ${counts}`);
console.log(`Tokens: ${response.usage.input_tokens} in, ${response.usage.output_tokens} out`);
