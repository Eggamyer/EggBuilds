// ===== STATE MANAGEMENT =====
let testResults = [];
let activeTests = [];
let stats = {
    total: 0,
    passed: 0,
    failed: 0,
    passRate: 0
};

// ===== TEST SUITES & ENVIRONMENTS =====
const TEST_SUITES = [
    'Login Tests',
    'API Tests',
    'UI Component Tests',
    'E2E Smoke Tests',
    'Performance Tests',
    'Security Tests'
];

const ENVIRONMENTS = ['dev', 'staging', 'prod'];

const ENV_DISPLAY = {
    'dev': '🪺 Dev Nest',
    'staging': '🪺 Staging Nest',
    'prod': '🪺 Production Nest'
};

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', () => {
    loadFromLocalStorage();
    // Recalculate stats from the saved results so the two can never disagree
    updateStats();
    renderResults();
    setupEventListeners();
});

// ===== EVENT LISTENERS =====
function setupEventListeners() {
    const incubateBtn = document.getElementById('incubate-btn');
    const filterEnv = document.getElementById('filter-environment');
    const filterStatus = document.getElementById('filter-status');

    incubateBtn.addEventListener('click', handleIncubateClick);
    filterEnv.addEventListener('change', renderResults);
    filterStatus.addEventListener('change', renderResults);
}

// ===== INCUBATE NEW TESTS =====
async function handleIncubateClick() {
    const btn = document.getElementById('incubate-btn');
    const status = document.getElementById('incubator-status');
    const runningBadge = document.getElementById('running-badge');

    // Disable button during test run
    btn.disabled = true;
    status.textContent = 'Incubating tests... 🔥';
    runningBadge.style.display = 'inline-block';

    // Generate random number of tests (3-6)
    const numTests = Math.floor(Math.random() * 4) + 3;

    // Create test instances
    const tests = [];
    for (let i = 0; i < numTests; i++) {
        const test = {
            id: `test-${Date.now()}-${i}`,
            suite: TEST_SUITES[Math.floor(Math.random() * TEST_SUITES.length)],
            environment: ENVIRONMENTS[Math.floor(Math.random() * ENVIRONMENTS.length)],
            status: 'running',
            startTime: new Date().toISOString()
        };
        tests.push(test);
        activeTests.push(test);
    }

    // Render running tests
    renderActiveTests();

    // Simulate test execution (2-5 seconds per test)
    for (let i = 0; i < tests.length; i++) {
        const test = tests[i];
        const duration = Math.random() * 3000 + 2000; // 2-5 seconds

        await new Promise(resolve => setTimeout(resolve, duration));

        // 80% pass rate
        const passed = Math.random() > 0.2;
        test.status = passed ? 'passed' : 'failed';
        test.endTime = new Date().toISOString();
        test.duration = Math.round(duration / 1000);

        // Move to results
        activeTests = activeTests.filter(t => t.id !== test.id);
        testResults.unshift(test); // Add to beginning

        // Update displays
        renderActiveTests();
        updateStats();
        renderResults();
        saveToLocalStorage();
    }

    // Re-enable button
    btn.disabled = false;
    status.textContent = 'Incubation complete! 🎉';
    runningBadge.style.display = 'none';

    setTimeout(() => {
        status.textContent = 'Ready to incubate';
    }, 3000);
}

// ===== RENDER ACTIVE TESTS =====
function renderActiveTests() {
    const container = document.getElementById('active-incubator');

    if (activeTests.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p>No tests currently running</p>
                <p class="empty-subtitle">Click "Incubate New Tests" to start</p>
            </div>
        `;
        return;
    }

    container.innerHTML = activeTests.map(test => `
        <div class="egg-card running">
            <span class="egg-icon">🥚</span>
            <div class="egg-status">Running...</div>
            <div class="egg-suite">${test.suite}</div>
            <div class="egg-env">${ENV_DISPLAY[test.environment]}</div>
        </div>
    `).join('');
}

// ===== RENDER RESULTS =====
function renderResults() {
    const container = document.getElementById('results-grid');
    const filterEnv = document.getElementById('filter-environment').value;
    const filterStatus = document.getElementById('filter-status').value;

    // Apply filters
    let filtered = testResults;

    if (filterEnv !== 'all') {
        filtered = filtered.filter(test => test.environment === filterEnv);
    }

    if (filterStatus !== 'all') {
        filtered = filtered.filter(test => test.status === filterStatus);
    }

    // Limit to 20 most recent
    filtered = filtered.slice(0, 20);

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p>No test results yet</p>
                <p class="empty-subtitle">Run your first test to see results here</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.map(test => {
        const icon = test.status === 'passed' ? '🐣' : '🔴';
        const statusText = test.status === 'passed' ? 'Hatched! ✅' : 'Cracked ❌';

        return `
            <div class="egg-card ${test.status}" title="${test.suite} - ${test.duration}s">
                <span class="egg-icon">${icon}</span>
                <div class="egg-status">${statusText}</div>
                <div class="egg-suite">${test.suite}</div>
                <div class="egg-env">${ENV_DISPLAY[test.environment]}</div>
            </div>
        `;
    }).join('');
}

// ===== UPDATE STATS =====
function updateStats() {
    stats.total = testResults.length;
    stats.passed = testResults.filter(t => t.status === 'passed').length;
    stats.failed = testResults.filter(t => t.status === 'failed').length;
    stats.passRate = stats.total > 0
        ? Math.round((stats.passed / stats.total) * 100)
        : 0;

    renderStats();
}

function renderStats() {
    document.getElementById('total-tests').textContent = stats.total;
    document.getElementById('passed-tests').textContent = stats.passed;
    document.getElementById('failed-tests').textContent = stats.failed;
    document.getElementById('pass-rate').textContent = `${stats.passRate}%`;
}

// ===== LOCAL STORAGE =====
function saveToLocalStorage() {
    localStorage.setItem('eggbuilds-results', JSON.stringify(testResults));
    localStorage.setItem('eggbuilds-stats', JSON.stringify(stats));
}

function loadFromLocalStorage() {
    const savedResults = localStorage.getItem('eggbuilds-results');
    const savedStats = localStorage.getItem('eggbuilds-stats');

    if (savedResults) {
        testResults = JSON.parse(savedResults);
    }

    if (savedStats) {
        stats = JSON.parse(savedStats);
    }
}

// ===== DEMO DATA GENERATOR =====
// Uncomment to populate with demo data on first load
function generateDemoData() {
    if (testResults.length > 0) return; // Already has data

    const now = new Date();
    for (let i = 0; i < 15; i++) {
        const date = new Date(now.getTime() - (i * 24 * 60 * 60 * 1000)); // Past 15 days
        const test = {
            id: `demo-${i}`,
            suite: TEST_SUITES[Math.floor(Math.random() * TEST_SUITES.length)],
            environment: ENVIRONMENTS[Math.floor(Math.random() * ENVIRONMENTS.length)],
            status: Math.random() > 0.2 ? 'passed' : 'failed',
            startTime: date.toISOString(),
            endTime: date.toISOString(),
            duration: Math.floor(Math.random() * 10) + 3
        };
        testResults.push(test);
    }

    updateStats();
    renderResults();
    saveToLocalStorage();
}

// Uncomment to load demo data on first visit
// generateDemoData();

// ===== LIVE TEST RUNS =====
// Real Playwright runs: CircleCI writes each run to DynamoDB, and this
// read-only Lambda function URL returns them (see terraform/lambda.tf)
const RUNS_API_URL = 'https://g5ce5iamirfmx5h5ae62g6mi5a0avcmy.lambda-url.us-east-1.on.aws/';
const RUNS_LIMIT = 30;

const RUN_TYPE_DESCRIPTIONS = {
    nightly: 'Every night at 03:00 UTC, the full Playwright suite runs against the live eggbuilds.com.',
    push: 'Every push to GitHub runs the suite in CircleCI against that commit\'s code.'
};

const liveRunsCache = {};
let liveRunType = 'nightly';

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.live-tab').forEach(tab => {
        tab.addEventListener('click', () => selectLiveRunType(tab.dataset.type));
    });
    loadLiveRuns();
});

function selectLiveRunType(type) {
    liveRunType = type;
    document.querySelectorAll('.live-tab').forEach(tab => {
        const isActive = tab.dataset.type === type;
        tab.classList.toggle('active', isActive);
        tab.setAttribute('aria-selected', String(isActive));
    });
    document.getElementById('live-description').textContent = RUN_TYPE_DESCRIPTIONS[type];
    loadLiveRuns();
}

async function loadLiveRuns() {
    const type = liveRunType;

    if (!liveRunsCache[type]) {
        renderLiveMessage('Loading runs...');
        try {
            const response = await fetch(`${RUNS_API_URL}?type=${type}&limit=${RUNS_LIMIT}`);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const data = await response.json();
            liveRunsCache[type] = data.runs;
        } catch (error) {
            console.error('Failed to load live runs:', error);
            if (type === liveRunType) {
                renderLiveMessage('Couldn\'t load test runs right now. Please try again later.', 'error');
            }
            return;
        }
    }

    // Ignore a response for a tab the user has already left
    if (type !== liveRunType) return;

    const runs = liveRunsCache[type];
    if (runs.length === 0) {
        renderLiveMessage(type === 'nightly'
            ? 'No nightly runs yet. The live site is tested every night at 03:00 UTC.'
            : 'No push runs yet.');
        return;
    }

    // API returns newest first; history and timeline read oldest → newest
    const chronological = [...runs].reverse();
    renderLatestRun(runs[0]);
    renderRunHistory(chronological);
    renderRunTimeline(chronological);
}

function renderLiveMessage(message, kind = '') {
    document.getElementById('live-latest').innerHTML =
        `<p class="live-message ${kind}">${escapeHtml(message)}</p>`;
    document.getElementById('live-history').innerHTML = '';
    document.getElementById('live-timeline').innerHTML = '';
}

function renderLatestRun(run) {
    const passed = run.status === 'passed';
    const buildUrl = safeHttpsUrl(run.buildUrl);
    const failedList = run.failedTests?.length
        ? `<ul class="live-failures">${run.failedTests.map(name => renderFailure(name, run.triage)).join('')}</ul>`
        : '';
    const triageSummary = run.triage?.summary
        ? `<p class="triage-summary"><span class="triage-label">🤖 AI triage</span> ${escapeHtml(run.triage.summary)}</p>`
        : '';
    const flakyNote = run.flaky > 0 ? ` · ${run.flaky} flaky` : '';

    document.getElementById('live-latest').innerHTML = `
        <div class="live-latest-card ${passed ? 'passed' : 'failed'}">
            <span class="live-latest-icon">${passed ? '🐣' : '🔴'}</span>
            <div class="live-latest-info">
                <p class="live-latest-status">
                    Latest run ${passed ? 'passed' : 'failed'}:
                    <strong>${run.passed}/${run.total}</strong> tests passed${flakyNote}
                </p>
                <p class="live-latest-meta">
                    ${escapeHtml(formatRelativeTime(run.startTime))}
                    · ${formatDuration(run.durationMs)}
                    ${run.commitSha ? `· commit <a href="https://github.com/Eggamyer/EggBuilds/commit/${encodeURIComponent(run.commitSha)}" target="_blank" rel="noopener">${escapeHtml(run.commitSha.slice(0, 7))}</a>` : ''}
                    ${buildUrl ? `· <a href="${escapeHtml(buildUrl)}" target="_blank" rel="noopener">CircleCI build</a>` : ''}
                </p>
                ${triageSummary}
                ${failedList}
            </div>
        </div>
        ${renderLighthouse(run.lighthouse)}
    `;
}

// Lighthouse scores (scripts/lighthouse.mjs), recorded on nightly runs only
const LIGHTHOUSE_CATEGORIES = [
    ['performance', 'Performance'],
    ['accessibility', 'Accessibility'],
    ['bestPractices', 'Best Practices'],
    ['seo', 'SEO']
];

function renderLighthouse(lighthouse) {
    if (!lighthouse?.scores) return '';

    const gauges = LIGHTHOUSE_CATEGORIES.map(([key, label]) => {
        const score = lighthouse.scores[key];
        if (typeof score !== 'number') return '';
        // Lighthouse's own bands: 90+ good, 50-89 needs improvement, under 50 poor
        const band = score >= 90 ? 'good' : score >= 50 ? 'average' : 'poor';
        return `
            <div class="lighthouse-score ${band}">
                <span class="lighthouse-value">${score}</span>
                <span class="lighthouse-label">${label}</span>
            </div>
        `;
    }).join('');

    const device = lighthouse.formFactor === 'desktop' ? 'desktop' : 'mobile';
    return `
        <div class="lighthouse" role="group" aria-label="Lighthouse scores">
            <h3 class="live-heading">Lighthouse <span class="subtitle">${device}, latest nightly run</span></h3>
            <div class="lighthouse-scores">${gauges}</div>
        </div>
    `;
}

// AI triage (scripts/triage-failures.mjs) labels each failure flaky / app bug / test bug
const TRIAGE_CATEGORIES = {
    flaky: 'Flaky',
    app_bug: 'App bug',
    test_bug: 'Test bug'
};

function renderFailure(name, triage) {
    const verdict = triage?.failures?.find(f => f.test === name);
    if (!verdict || !TRIAGE_CATEGORIES[verdict.category]) {
        return `<li>${escapeHtml(name)}</li>`;
    }

    return `
        <li>
            ${escapeHtml(name)}
            <span class="triage-badge ${verdict.category}">${TRIAGE_CATEGORIES[verdict.category]}</span>
            <span class="triage-confidence">${escapeHtml(verdict.confidence)} confidence</span>
            <p class="triage-detail">${escapeHtml(verdict.rootCause)}</p>
            <p class="triage-detail"><strong>Fix:</strong> ${escapeHtml(verdict.suggestedFix)}</p>
        </li>
    `;
}

function renderRunHistory(runs) {
    document.getElementById('live-history').innerHTML = runs.map(run => {
        const passed = run.status === 'passed';
        const label = `${formatDateTime(run.startTime)}: ${run.passed}/${run.total} passed` +
            (run.flaky > 0 ? `, ${run.flaky} flaky` : '');
        const icon = passed ? '🐣' : '🔴';
        const content = `<span class="run-egg-icon" aria-hidden="true">${icon}</span>`;
        const buildUrl = safeHttpsUrl(run.buildUrl);

        return buildUrl
            ? `<a class="run-egg ${run.status}" href="${escapeHtml(buildUrl)}" target="_blank" rel="noopener" title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}">${content}</a>`
            : `<span class="run-egg ${run.status}" title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}">${content}</span>`;
    }).join('');
}

function renderRunTimeline(runs) {
    const longest = Math.max(...runs.map(run => run.durationMs), 1);

    document.getElementById('live-timeline').innerHTML = runs.map(run => {
        const height = Math.max(Math.round((run.durationMs / longest) * 100), 4);
        const label = `${formatDateTime(run.startTime)}: ${formatDuration(run.durationMs)}`;
        // role="img" makes the bar a labeled graphic for screen readers
        return `<div class="timeline-bar ${run.status}" style="height: ${height}%" role="img" title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}"></div>`;
    }).join('');
}

// ===== FORMATTING HELPERS =====
// Only link to https URLs, so stored data can never inject javascript: links
function safeHttpsUrl(url) {
    return typeof url === 'string' && url.startsWith('https://') ? url : null;
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatDuration(ms) {
    const seconds = Math.round(ms / 1000);
    return seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

function formatDateTime(iso) {
    return new Date(iso).toLocaleString(undefined, {
        month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
    });
}

function formatRelativeTime(iso) {
    const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
    const days = Math.round(hours / 24);
    return `${days} day${days === 1 ? '' : 's'} ago`;
}
