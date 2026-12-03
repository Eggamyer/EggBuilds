# 🐣 EggBuilds: Automation Metrics Dashboard

**Live site: [eggbuilds.com](https://eggbuilds.com)**

A QA automation portfolio project: a Playwright + TypeScript test suite (functional, accessibility and visual regression) that runs in CircleCI on every push and every night against the live site, records each run in AWS DynamoDB, has Claude triage nightly failures, and shows the real results on the site it tests. All AWS infrastructure is defined in Terraform.

## What's on the site

- **About:** who built it, with links to [LinkedIn](https://www.linkedin.com/in/willegg/) and this repository.
- **🌙 Live Test Runs** shows real Playwright runs from CircleCI:
  - **Nightly** runs the full suite against the live eggbuilds.com every night at 03:00 UTC.
  - **On push** runs the suite against each commit's code when it's pushed to GitHub.
  - For each tab: the latest result (with failing test names if any), links to the commit and CircleCI build, the run history, and run durations.
  - When a nightly run fails, each failing test shows Claude's verdict (app bug, test bug or flaky) with a root cause and suggested fix.
  - The Nightly tab also shows the live site's Lighthouse scores (Performance, Accessibility, Best Practices, SEO) from the latest run.
- **🔧 How This Site Is Tested** summarizes the pipeline below for visitors who won't read this README.
- **🧪 Interactive Demo** is an egg-themed test runner simulation. Click *Incubate New Tests* and watch eggs hatch (pass) or crack (fail). It's simulated in the browser and saved only to your browser's localStorage.

## How it works

```mermaid
flowchart LR
    push["git push"] --> gh["GitHub<br/>gh-pages branch"]
    gh --> pages["GitHub Pages<br/>eggbuilds.com"]
    gh -- push trigger --> ci["CircleCI<br/>Playwright suite"]
    cron["Nightly schedule<br/>03:00 UTC"] --> ci
    ci -- "nightly failures<br/>(OIDC, no API key)" --> claude["Claude API<br/>failure triage"]
    ci -- "OIDC → short-lived role<br/>PutItem only" --> ddb[("DynamoDB<br/>run history")]
    ddb -- Query --> lambda["Lambda<br/>function URL"]
    lambda -- "JSON (CORS: eggbuilds.com)" --> pages
```

1. **Push:** a push to `gh-pages` publishes the site via GitHub Pages and starts a CircleCI pipeline that runs the Playwright suite against that commit's files.
2. **Nightly:** a scheduled CircleCI trigger runs the same suite against the deployed site at https://eggbuilds.com.
3. **Triage (nightly failures only):** [`scripts/triage-failures.mjs`](scripts/triage-failures.mjs) sends each failure's errors, page snapshot and the relevant source to Claude (Opus 5.5) in a single API call with a JSON schema, and gets back a category, confidence, root cause and suggested fix per failure. CircleCI authenticates to Anthropic with workload identity federation (its OIDC token is exchanged for a 10-minute access token), so no API key is stored. Triage is best effort and never fails the build; on passing nights it only verifies the credentials.
4. **Lighthouse (nightly only):** [`scripts/lighthouse.mjs`](scripts/lighthouse.mjs) audits the live site with Lighthouse (mobile, using Playwright's Chromium) and saves the four category scores; the full HTML report is kept with the CircleCI build. Scores are recorded, not enforced.
5. **Record:** after every run, pass or fail, CircleCI exchanges its OIDC token for temporary AWS credentials and [`scripts/record-run.mjs`](scripts/record-run.mjs) writes one item per run to DynamoDB: counts, duration, failing and flaky test names, commit and build links, plus the triage and Lighthouse scores when present. There are no long-lived AWS keys anywhere.
6. **Display:** the dashboard fetches run history from a read-only Lambda function URL ([`lambda/get-runs`](lambda/get-runs/index.mjs)) and renders it.

## Tech stack

| Area | Tools |
| --- | --- |
| Testing | Playwright, TypeScript, page object model, axe-core (WCAG 2.1 AA), `toHaveScreenshot` visual regression, Lighthouse |
| CI/CD | CircleCI (push + scheduled pipelines, JUnit test results, HTML report artifacts, CI-rendered visual baselines) |
| AI | Claude API (structured outputs) for failure triage, authenticated via workload identity federation |
| Cloud | AWS DynamoDB, Lambda (function URL), IAM OIDC federation, S3, CloudWatch Logs, Budgets |
| Infrastructure as code | Terraform (S3 backend with native state locking) |
| Frontend | HTML, CSS, vanilla JavaScript (no build step) |
| Hosting | GitHub Pages with a custom domain |

## Test suite

49 Playwright tests in [`egg-tests/`](egg-tests/), organized by feature and sharing a `DashboardPage` page object:

| Spec | Covers |
| --- | --- |
| `about.spec.ts` | About section (photo loads, name, role), LinkedIn/GitHub links, pipeline explainer, link-preview metadata, custom 404 page |
| `live-runs.spec.ts` | Real run history section, with the API mocked: latest run, failures, AI triage badges, Lighthouse scores and color bands, tab switching, empty and error states, HTML escaping |
| `accessibility.spec.ts` | axe-core WCAG 2.1 A/AA scans on load, after a demo run and at mobile width, plus labeled controls |
| `visual.spec.ts` | Screenshot comparisons of the full dashboard (desktop and mobile) and the live runs section |
| `filters.spec.ts` | Environment, status and combined filters on seeded results, including the empty state |
| `layout.spec.ts` | Title, stat cards, section titles, empty state, footer |
| `incubate.spec.ts` | Starting a simulated run, running eggs, hatched results |
| `stats.spec.ts`, `persistence.spec.ts` | Stat updates and localStorage persistence |
| `responsive.spec.ts`, `theme.spec.ts` | Mobile/tablet layouts, theme, animations |

Tests are built to be deterministic: live data is mocked with `page.route`, filter, icon and visual tests start from seeded results instead of random simulated runs, and simulated runs are awaited through UI state (the Incubate button re-enabling) rather than fixed sleeps. CI retries failures up to twice, and retried passes are recorded as flaky.

**Visual regression:** every input to the screenshots is fixed (mocked API, seeded results, frozen clock, locale and timezone, animations disabled). Baselines live in `egg-tests/visual.spec.ts-snapshots/` and are rendered on Linux by CircleCI, since fonts and emoji differ by OS; the visual tests are skipped on other platforms. To approve a visual change, trigger the pipeline with the `update-snapshots` parameter set to `true`, then commit the images from that job's artifacts.

## AWS infrastructure

Everything in [`terraform/`](terraform/):

| File | Resources |
| --- | --- |
| `dynamodb.tf` | `eggbuilds-test-runs` table (on-demand; `pk = RUN#nightly\|RUN#push`, `sk = start time`) |
| `circleci-oidc.tf` | CircleCI OIDC provider + role that only this CircleCI project can assume, allowed only `dynamodb:PutItem` on the table |
| `lambda.tf` | Read-only Lambda (`dynamodb:Query` only), public function URL with CORS limited to the site, 14-day log retention |
| `budget.tf` | Monthly cost alert emails |
| `state-bucket.tf` | Private, versioned, encrypted, TLS-only S3 bucket holding Terraform state |

Expected AWS cost is effectively $0/month within the free tiers. Claude triage only runs when a nightly run fails, at a few cents per triage, from prepaid credit with auto-reload off.

## Running locally

Requires Node.js 22+.

```bash
git clone https://github.com/Eggamyer/EggBuilds.git
cd EggBuilds
npm install
npx playwright install chromium

npm test                  # run the suite against the local files (visual tests run on Linux only)
npm run test:ui           # Playwright UI mode
npm run test:report       # open the last HTML report

BASE_URL=https://eggbuilds.com/ npm test   # run against the live site
```

To view the site, open `index.html` in a browser. The Live Test Runs section only loads data when served from eggbuilds.com or VS Code Live Server (`http://127.0.0.1:5501`), the origins the API allows.

To work on the infrastructure (requires AWS credentials, e.g. `aws login`):

```bash
cd terraform
cp terraform.tfvars.example terraform.tfvars   # then set your values
terraform init
terraform plan
```

## Project structure

```
├── index.html, app.js, styles.css   # The dashboard (no build step)
├── 404.html, favicon.svg            # Custom not-found page and site icon
├── Pictures/                        # Headshot, avatar crop, link-preview image
├── egg-tests/                       # Playwright specs + pages/dashboard.page.ts
├── playwright.config.ts
├── .circleci/config.yml             # Push, nightly and update-snapshots workflows
├── scripts/triage-failures.mjs      # Claude triage of nightly failures
├── scripts/lighthouse.mjs           # Nightly Lighthouse audit of the live site
├── scripts/record-run.mjs           # Writes each CI run to DynamoDB
├── lambda/get-runs/                 # Read-only run history API
├── terraform/                       # All AWS infrastructure
└── archive/                         # Earlier JavaScript course projects
```

## Why eggs?

The egg theme is a metaphor for test automation: **eggs** are tests, **incubation** is a run in progress, **hatching** is a pass ✅ and **cracking** is a failure ❌.

## Roadmap

- Run the suite in the official Playwright Docker image, locally and in CI, for identical environments
- Lighthouse score thresholds once there's enough history to set them without false alarms

## Author

**Will Egg**, Staff QA Engineer · GitHub [@Eggamyer](https://github.com/Eggamyer)

---

*From learning projects to production automation, built with* 🐔
