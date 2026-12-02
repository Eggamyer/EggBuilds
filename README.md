# 🐣 EggBuilds: Automation Metrics Dashboard

**Live site: [eggbuilds.com](https://eggbuilds.com)**

A QA automation portfolio project: a Playwright + TypeScript test suite that runs in CircleCI on every push and every night against the live site, records each run in AWS DynamoDB, and shows the real results on the site it tests. All AWS infrastructure is defined in Terraform.

## What's on the site

- **🌙 Live Test Runs** shows real Playwright runs from CircleCI:
  - **Nightly** runs the full suite against the live eggbuilds.com every night at 03:00 UTC.
  - **On push** runs the suite against each commit's code when it's pushed to GitHub.
  - For each tab: the latest result (with failing test names if any), links to the commit and CircleCI build, the run history, and run durations.
- **🧪 Interactive Demo** is an egg-themed test runner simulation. Click *Incubate New Tests* and watch eggs hatch (pass) or crack (fail). It's simulated in the browser and saved only to your browser's localStorage.

## How it works

```mermaid
flowchart LR
    push["git push"] --> gh["GitHub<br/>gh-pages branch"]
    gh --> pages["GitHub Pages<br/>eggbuilds.com"]
    gh -- push trigger --> ci["CircleCI<br/>Playwright suite"]
    cron["Nightly schedule<br/>03:00 UTC"] --> ci
    ci -- "OIDC → short-lived role<br/>PutItem only" --> ddb[("DynamoDB<br/>run history")]
    ddb -- Query --> lambda["Lambda<br/>function URL"]
    lambda -- "JSON (CORS: eggbuilds.com)" --> pages
```

1. **Push:** a push to `gh-pages` publishes the site via GitHub Pages and starts a CircleCI pipeline that runs the Playwright suite against that commit's files.
2. **Nightly:** a scheduled CircleCI trigger runs the same suite against the deployed site at https://eggbuilds.com.
3. **Record:** after every run, pass or fail, CircleCI exchanges its OIDC token for temporary AWS credentials and [`scripts/record-run.mjs`](scripts/record-run.mjs) writes one item per run to DynamoDB: counts, duration, failing and flaky test names, commit and build links. There are no long-lived AWS keys anywhere.
4. **Display:** the dashboard fetches run history from a read-only Lambda function URL ([`lambda/get-runs`](lambda/get-runs/index.mjs)) and renders it.

## Tech stack

| Area | Tools |
| --- | --- |
| Testing | Playwright, TypeScript, page object model |
| CI/CD | CircleCI (push + scheduled pipelines, JUnit test results, HTML report artifacts) |
| Cloud | AWS DynamoDB, Lambda (function URL), IAM OIDC federation, S3, CloudWatch Logs, Budgets |
| Infrastructure as code | Terraform (S3 backend with native state locking) |
| Frontend | HTML, CSS, vanilla JavaScript (no build step) |
| Hosting | GitHub Pages with a custom domain |

## Test suite

30 Playwright tests in [`egg-tests/`](egg-tests/), organized by feature and sharing a `DashboardPage` page object:

| Spec | Covers |
| --- | --- |
| `live-runs.spec.ts` | Real run history section, with the API mocked: latest run, failures, tab switching, empty and error states, HTML escaping |
| `layout.spec.ts` | Title, stat cards, section titles, empty state, footer |
| `incubate.spec.ts` | Starting a simulated run, running eggs, hatched results |
| `filters.spec.ts` | Environment and status filters |
| `stats.spec.ts`, `persistence.spec.ts` | Stat updates and localStorage persistence |
| `responsive.spec.ts`, `theme.spec.ts` | Mobile/tablet layouts, theme, animations |

Simulated runs are awaited through UI state (the Incubate button re-enabling) rather than fixed sleeps, and anything that depends on live data is mocked with `page.route`. CI retries failures up to twice, and retried passes are recorded as flaky.

## AWS infrastructure

Everything in [`terraform/`](terraform/):

| File | Resources |
| --- | --- |
| `dynamodb.tf` | `eggbuilds-test-runs` table (on-demand; `pk = RUN#nightly\|RUN#push`, `sk = start time`) |
| `circleci-oidc.tf` | CircleCI OIDC provider + role that only this CircleCI project can assume, allowed only `dynamodb:PutItem` on the table |
| `lambda.tf` | Read-only Lambda (`dynamodb:Query` only), public function URL with CORS limited to the site, 14-day log retention |
| `budget.tf` | Monthly cost alert emails |
| `state-bucket.tf` | Private, versioned, encrypted, TLS-only S3 bucket holding Terraform state |

Expected cost is effectively $0/month within AWS's free tiers.

## Running locally

Requires Node.js 22+.

```bash
git clone https://github.com/Eggamyer/Javascript-Projects.git
cd Javascript-Projects
npm install
npx playwright install chromium

npm test                  # run the suite against the local files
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
├── egg-tests/                       # Playwright specs + pages/dashboard.page.ts
├── playwright.config.ts
├── .circleci/config.yml             # Push + nightly workflows
├── scripts/record-run.mjs           # Writes each CI run to DynamoDB
├── lambda/get-runs/                 # Read-only run history API
├── terraform/                       # All AWS infrastructure
└── archive/                         # Earlier JavaScript course projects
```

## Why eggs?

The egg theme is a metaphor for test automation: **eggs** are tests, **incubation** is a run in progress, **hatching** is a pass ✅ and **cracking** is a failure ❌.

## Roadmap

- Accessibility scanning with `@axe-core/playwright`
- AI-assisted triage of nightly failures (flaky vs. app bug vs. test bug), shown on the dashboard

## Author

**Will Egg**, Staff QA Engineer · GitHub [@Eggamyer](https://github.com/Eggamyer)

---

*From learning projects to production automation, built with* 🐔
