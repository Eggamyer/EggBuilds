# 🥚 Egg-Tests - EggBuilds Test Suite

TypeScript + Playwright test automation for the EggBuilds dashboard.

## 📋 Test Suites

Tests are split by feature. Shared selectors and actions live in the
`DashboardPage` page object (`pages/dashboard.page.ts`).

| File | Covers |
| ---- | ------ |
| **layout.spec.ts** | Page title, stat cards, section titles, empty state, footer |
| **incubate.spec.ts** | Incubate button, running eggs, hatched results |
| **stats.spec.ts** | Stat counters update after a run |
| **persistence.spec.ts** | Results survive a reload (localStorage) |
| **filters.spec.ts** | Environment and status filter options and behavior |
| **responsive.spec.ts** | Mobile (375px) and tablet (768px) layouts |
| **theme.spec.ts** | Theme colors, egg icons, hover effects, animations, contrast |

## 🚀 Running Tests

### Install Dependencies
```bash
npm install
```

### Run All Tests
```bash
npm test
```

### Run with UI Mode (Interactive)
```bash
npm run test:ui
```

### Run in Headed Mode (See Browser)
```bash
npm run test:headed
```

### View Test Report
```bash
npm run test:report
```

### Debug Tests
```bash
npm run test:debug
```

## 📊 Test Coverage

- **Total Tests**: 24
- **Test Suites**: 7
- **Browsers**: Chromium
- **Coverage Areas**:
  - ✅ UI Components
  - ✅ User Interactions
  - ✅ Data Persistence
  - ✅ Filters & Search
  - ✅ Responsive Design
  - ✅ Animations
  - ✅ Accessibility

## 🎯 CI/CD Integration

These tests run automatically on CircleCI:
- **Every push to `gh-pages`**: against the pushed files
- **Nightly at 03:00 UTC**: against the live site (https://eggbuilds.com)

Test results are:
- Stored in DynamoDB (coming soon)
- Displayed on the EggBuilds dashboard
- Reported in CircleCI artifacts

## 📁 Test Structure

```
egg-tests/
├── pages/
│   └── dashboard.page.ts   # Page object (selectors + actions)
├── layout.spec.ts
├── incubate.spec.ts
├── stats.spec.ts
├── persistence.spec.ts
├── filters.spec.ts
├── responsive.spec.ts
├── theme.spec.ts
└── README.md               # This file
```

## 🔧 Configuration

- **playwright.config.ts** - Playwright configuration
- **tsconfig.json** - TypeScript configuration
- **package.json** - Dependencies and scripts

## 📈 Test Metrics

Tests generate metrics including:
- Test suite name
- Environment (dev/staging/prod)
- Pass/Fail status
- Duration
- Timestamp

These metrics power the EggBuilds dashboard visualization!

## 🐛 Debugging

If tests fail:
1. Run with `--debug` flag
2. Check screenshots in `test-results/`
3. Review trace files
4. Check `test-results.json` for details

## 🎨 Egg Theme

Tests follow the egg metaphor:
- 🥚 **Eggs** = Test suites
- 🔥 **Incubation** = Tests running
- 🐣 **Hatching** = Tests passing
- 🔴 **Cracking** = Tests failing

---

*Automating automation - one egg at a time!* 🐔
