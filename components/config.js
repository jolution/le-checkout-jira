// Intentionally kept: planned log levels, do not remove as dead code.
// TODO: Add more log levels
/*
  INFO: 1,
  VERBOSE: 2,
  WARNING: 3,
  ERROR: 4
  */
const LOG_LEVEL = {
  NONE: 0,
  ALL: 1,
};

const BRANCH_PREFIXES = {
  feature: '✨',
  fix: '🐛',
  docs: '📝',
  style: '🎨',
  refactor: '♻️',
  build: '📦',
  ci: '👷',
  perf: '⚡',
  test: '✅',
  chore: '🔧',
  revert: '⏪',
};

// Jira markup the panel depends on; update here when Jira changes its DOM
const JIRA_SELECTORS = Object.freeze({
  cloudTarget:
    '[data-testid="work-item-layout.layout-sidebar.reorder-section.details"]',
  cloudTitle: 'h1',
  onPremiseTarget: '#viewissue-devstatus-panel',
  onPremiseTitle: '#summary-val',
});

// REST v2 exists on Cloud and on-premise; v3 is Cloud only
const JIRA_API = Object.freeze({
  issuePath: '/rest/api/2/issue',
  issueFields: 'summary,issuetype',
});

const CONFIG = {
  LOG_LEVEL: LOG_LEVEL.NONE,
  LOG_IDENTIFIER: '[LE_CHECKOUT]',
  BRANCH_PREFIXES: BRANCH_PREFIXES,
  JIRA_SELECTORS: JIRA_SELECTORS,
  JIRA_API: JIRA_API,
};

export default CONFIG;
