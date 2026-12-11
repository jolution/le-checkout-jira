/**
 * @fileOverview This file contains the JavaScript code for the Git Branch extension.
 * @module GitBranchExtension
 * @description This script enhances Jira pages by adding functionality related to Git branches.
 * @license Definition can be found in the LICENSE file.
 *
 * @author Julian Kasimir, Jochen Simon
 */

import { buildBranchName } from '../branch-name.js';
import CONFIG from '../config.js';
import { localize } from '../locales/i18n.js';
import {
  DEFAULTS,
  buildCommand,
  buildDisplay,
  normalizeSettings,
} from '../settings.js';
import { insertAfter, isJiraCloud, isJiraOnPremise, logThis } from './utils.js';

function getSettings() {
  try {
    return normalizeSettings(
      JSON.parse(document.documentElement.dataset.leCheckoutSettings ?? '{}'),
    );
  } catch {
    return DEFAULTS;
  }
}

// The module may run after the load event (e.g. when injected late), so start right away then
const whenLoaded = (callback) => {
  if (document.readyState === 'complete') {
    callback();
    return;
  }

  window.addEventListener('load', callback, { once: true });
};

const isJiraReady = () =>
  // biome-ignore lint/correctness/noUndeclaredVariables: Jira page global
  typeof JIRA !== 'undefined' && typeof JIRA.Issue?.getIssueKey === 'function';

const detectIssueKey = () =>
  // biome-ignore lint/correctness/noUndeclaredVariables: Jira page global
  JIRA.Issue.getIssueId() !== null
    ? // biome-ignore lint/correctness/noUndeclaredVariables: Jira page global
      JIRA.Issue.getIssueKey()
    : window.location.href.match(/\/browse\/([A-Z0-9]+-\d+)/)?.[1] ?? null;

const findTarget = () =>
  isJiraCloud()
    ? document.querySelector(CONFIG.JIRA_SELECTORS.cloudTarget)
    : document.querySelector(CONFIG.JIRA_SELECTORS.onPremiseTarget);

// On-premise renders #summary-val, Jira Cloud only the issue heading
const readTitle = () =>
  (
    document.querySelector(CONFIG.JIRA_SELECTORS.onPremiseTitle) ??
    document.querySelector(CONFIG.JIRA_SELECTORS.cloudTitle)
  )?.textContent.trim() ?? '';

// The REST API is the same on Cloud and on-premise and, unlike the DOM, a stable contract.
// Only on-premise can run under a context path; on Cloud /jira/browse/ is a SPA route, not a prefix.
const fetchIssue = async (issueKey, signal) => {
  const contextPath = isJiraOnPremise()
    ? window.location.pathname.split('/browse/')[0]
    : '';
  try {
    const response = await fetch(
      `${contextPath}${CONFIG.JIRA_API.issuePath}/${encodeURIComponent(issueKey)}?fields=${CONFIG.JIRA_API.issueFields}`,
      { signal, headers: { Accept: 'application/json' } },
    );
    if (!response.ok) {
      return null;
    }
    const { fields } = await response.json();
    return {
      summary: fields?.summary?.trim() ?? '',
      isBug: fields?.issuetype?.name === 'Bug',
      isSubtask: fields?.issuetype?.subtask === true,
    };
  } catch (error) {
    logThis(`Could not load the issue: ${error}`);
    return null;
  }
};

const prefixLabel = (prefix, showEmojis) =>
  showEmojis ? `${CONFIG.BRANCH_PREFIXES[prefix]} ${prefix}` : prefix;

const icon = (shape) => `
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none"
    stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">${shape}</svg>`;
const chevronIcon = icon('<path d="m3 6 5 5 5-5"/>');
const branchIcon = icon(
  '<circle cx="4" cy="3" r="1.75"/><circle cx="4" cy="13" r="1.75"/><circle cx="12" cy="3" r="1.75"/><path d="M4 4.75v6.5M12 4.75C12 7 10 8 8 8s-4 1-4 3.25"/>',
);
const copyIcon = icon(
  '<rect x="6" y="6" width="9" height="9" rx="1.5"/><path d="M3.5 10H2.5A1.5 1.5 0 0 1 1 8.5v-6A1.5 1.5 0 0 1 2.5 1h6A1.5 1.5 0 0 1 10 2.5v1"/>',
);

const panelTemplate = () => {
  const { allowCustomName, showEmojis, showPreview } = getSettings();
  const options = Object.keys(CONFIG.BRANCH_PREFIXES)
    .map(
      (prefix) =>
        `<option value="${prefix}">${prefixLabel(prefix, showEmojis)}</option>`,
    )
    .join('');
  return `
    <details open class="le-checkout-details">
      <summary><span class="le-checkout-summary-icon">${chevronIcon}</span> <span data-i18n="panel.summary"></span></summary>
      <div class="le-checkout-grid" id="browser-extension-gitbranch__form">
        <div class="le-checkout-grid-select">
          <select id="browser-extension-gitbranch__select" data-i18n-aria-label="panel.type">
            ${options}
          </select>
          ${chevronIcon}
        </div>
        <div id="browser-extension-gitbranch__custom" class="le-checkout-grid-custom" ${allowCustomName ? '' : 'hidden'}>
          <input id="browser-extension-gitbranch__custom-name" type="text" data-i18n-aria-label="panel.customName" data-i18n-placeholder="panel.customPlaceholder">
          <button type="button" id="browser-extension-gitbranch__custom-clear" class="le-checkout-grid-clear" data-i18n-aria-label="panel.clear" data-i18n-title="panel.clear">×</button>
        </div>
        <div id="browser-extension-gitbranch__preview" class="le-checkout-grid-output" ${showPreview ? '' : 'hidden'}>
          ${branchIcon}
          <input id="browser-extension-gitbranch__input" type="text" readonly data-i18n-aria-label="panel.preview">
        </div>
        <button type="button" class="le-checkout-grid-copy" id="browser-extension-gitbranch__copy-btn">
          ${copyIcon}
          <span class="le-checkout-copy-label">
            <span class="le-checkout-copy-default" data-i18n="panel.copy"></span>
            <span class="le-checkout-copy-done" aria-hidden="true" data-i18n="panel.copied"></span>
          </span>
        </button>
      </div>
    </details>`;
};

const copyToClipboard = (text, container) => {
  const copyWithSelection = () => {
    const previousFocus = document.activeElement;
    const buffer = document.createElement('textarea');
    buffer.className = 'le-checkout-copy-buffer';
    buffer.value = text;
    buffer.readOnly = true;
    container.append(buffer);
    try {
      buffer.select();
      if (!document.execCommand('copy')) {
        logThis('Could not copy the Git command');
        return false;
      }
      return true;
    } catch (error) {
      logThis(`Could not copy the Git command: ${error}`);
      return false;
    } finally {
      buffer.remove();
      previousFocus?.focus({ preventScroll: true });
    }
  };

  if (navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true, copyWithSelection);
  }
  return Promise.resolve(copyWithSelection());
};

/**
 * Render the panel after `target` and wire it up.
 * @returns {{ container: HTMLElement, unmount: () => void }} unmount removes the panel and its document listeners
 */
const mountPanel = (target, { issueKey, title: domTitle }) => {
  let title = domTitle;
  const container = document.createElement('div');
  container.id = 'browser-extension-gitbranch__container';
  container.insertAdjacentHTML('afterbegin', panelTemplate());

  const find = (id) =>
    container.querySelector(`#browser-extension-gitbranch__${id}`);
  const select = find('select');
  const customName = find('custom-name');
  const output = find('input');
  const copyButton = find('copy-btn');

  // Set as a property, never interpolate page content into the HTML template
  if (getSettings().prefillTitle) {
    customName.value = title;
  }

  const branchName = () => {
    const custom = customName.value.trim();
    const name = getSettings().allowCustomName && custom ? custom : title;
    return name ? buildBranchName(select.value, issueKey, name) : '';
  };
  const refresh = () => {
    output.value = buildDisplay(getSettings(), branchName());
  };

  let prefixChosen = false;
  select.addEventListener('change', () => {
    prefixChosen = true;
    refresh();
  });
  customName.addEventListener('input', refresh);
  find('custom-clear').addEventListener('click', () => {
    customName.value = '';
    customName.focus();
    refresh();
  });

  let resetTimer;
  copyButton.addEventListener('click', async () => {
    const command = buildCommand(getSettings(), branchName());
    if (!(await copyToClipboard(command, container))) {
      return;
    }
    clearTimeout(resetTimer);
    copyButton.classList.add('is-copied');
    resetTimer = setTimeout(() => {
      copyButton.classList.remove('is-copied');
    }, 1500);
  });

  const listeners = new AbortController();
  document.addEventListener(
    'le-checkout-settings',
    () => {
      const { showEmojis, allowCustomName, showPreview, language } =
        getSettings();
      localize(container, language);
      find('custom').hidden = !allowCustomName;
      find('preview').hidden = !showPreview;
      for (const option of select.options) {
        option.textContent = prefixLabel(option.value, showEmojis);
      }
      refresh();
    },
    { signal: listeners.signal },
  );

  localize(container, getSettings().language);
  refresh();
  insertAfter(container, target);

  fetchIssue(issueKey, listeners.signal).then((issue) => {
    if (!issue || listeners.signal.aborted) {
      return;
    }
    if (issue.summary) {
      // Only replace the prefill if the user has not edited it yet
      if (getSettings().prefillTitle && customName.value === title) {
        customName.value = issue.summary;
      }
      title = issue.summary;
    }
    if (issue.isBug && !prefixChosen) {
      select.value = 'fix';
    }
    refresh();
  });

  return {
    container,
    unmount: () => {
      listeners.abort();
      clearTimeout(resetTimer);
      container.remove();
    },
  };
};

// Jira navigates between issues without reloading and may re-render the sidebar,
// so keep the panel in sync with whatever the DOM currently shows
const syncPanel = (() => {
  let mounted = null;
  return () => {
    const target = isJiraReady() ? findTarget() : null;
    const issueKey = target ? detectIssueKey() : null;
    if (
      mounted?.issueKey === issueKey &&
      mounted.target === target &&
      mounted.container.isConnected
    ) {
      return;
    }
    mounted?.unmount();
    mounted = null;
    if (issueKey) {
      logThis(`Mounting panel for ${issueKey}`);
      mounted = {
        issueKey,
        target,
        ...mountPanel(target, { issueKey, title: readTitle() }),
      };
    }
  };
})();

// Jira mutates the DOM constantly; check at most once per frame
let syncScheduled = false;
const scheduleSync = () => {
  if (syncScheduled) {
    return;
  }
  syncScheduled = true;
  requestAnimationFrame(() => {
    syncScheduled = false;
    syncPanel();
  });
};

whenLoaded(() => {
  new MutationObserver(scheduleSync).observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
  });
  syncPanel();
});
