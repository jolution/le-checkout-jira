/**
 * @fileOverview This file contains the JavaScript code for the Git Branch extension.
 * @module GitBranchExtension
 * @description This script enhances Jira pages by adding functionality related to Git branches.
 * @license Definition can be found in the LICENSE file.
 *
 * @author Julian Kasimir, Jochen Simon
 */

import CONFIG from '../config.js';
import { localize } from '../locales/i18n.js';
import { insertAfter, isJiraCloud, logThis } from './utils.js';

function getSettings() {
  const { DEFAULTS, normalizeSettings } = window.LeCheckoutSettings;
  try {
    return normalizeSettings(
      JSON.parse(document.documentElement.dataset.leCheckoutSettings ?? '{}'),
    );
  } catch {
    return DEFAULTS;
  }
}

function escapeHtml(unsafe = '') {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// check and limit the maximum length of a text
function checkMaxLength(text) {
  return text.length > 255 ? text.slice(0, 255) : text;
}

// approve a valid git branch name
function approveValidGitBranchName(branchName) {
  // Replace invalid characters with spaces
  const sanitizedBranchName = branchName.replace(/[^a-zA-Z0-9\/\-_]/g, '');

  // Check the maximum length
  return checkMaxLength(sanitizedBranchName);
}

function replaceUmlauts(str) {
  return str
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/Ä/g, 'Ae')
    .replace(/Ö/g, 'Oe')
    .replace(/Ü/g, 'Ue')
    .replace(/ß/g, 'ss');
}

// The module may run after the load event (e.g. when injected late), so start right away then
const whenLoaded = (callback) => {
  if (document.readyState === 'complete') {
    callback();
    return;
  }

  window.addEventListener('load', callback, { once: true });
};

const CLOUD_TARGET_SELECTOR =
  '[data-testid="work-item-layout.layout-sidebar.reorder-section.details"]';

// TODO: replace the polling and ABORT_ON_TRYS with a MutationObserver waiting for the target element
whenLoaded(() => {
  logThis('Page fully loaded');
  let TRYS = 0;
  let issueNumber = null;
  const waitForJIRA = setInterval(() => {
    logThis('Checking for JIRA...');

    if (TRYS > CONFIG.ABORT_ON_TRYS) {
      clearInterval(waitForJIRA);
      logThis('JIRA not available');
      return;
    }

    // The sidebar renders later than the header, so wait for it on Jira Cloud
    if (isJiraCloud() && !document.querySelector(CLOUD_TARGET_SELECTOR)) {
      TRYS++;
      return;
    }

    if (
      // biome-ignore lint/correctness/noUndeclaredVariables: <explanation>
      typeof JIRA !== 'undefined' && // biome-ignore lint/correctness/noUndeclaredVariables: <explanation>
      typeof JIRA.Issue !== 'undefined' && // biome-ignore lint/correctness/noUndeclaredVariables: <explanation>
      typeof JIRA.Issue.getIssueKey === 'function'
    ) {
      // Get JIRA issue Key
      // biome-ignore lint/correctness/noUndeclaredVariables: <explanation>
      if (JIRA.Issue.getIssueId() !== null) {
        // biome-ignore lint/correctness/noUndeclaredVariables: <explanation>
        issueNumber = JIRA.Issue.getIssueKey();
      } else {
        const currentUrl = window.location.href;

        const jiraIdMatch = currentUrl.match(/\/browse\/([A-Z0-9]+-\d+)/);

        if (jiraIdMatch) {
          issueNumber = jiraIdMatch[1];
        } else {
          clearInterval(waitForJIRA);
          logThis('JIRA KEY not available');
          return;
        }
      }

      clearInterval(waitForJIRA);
      logThis('JIRA is available');

      // TODO: extract to separate function like "getIssueTitle"
      // TODO: maybe extract different selector for jira on premise and cloud
      // Extracting the title
      let titleElement = document.getElementById('summary-val');

      // If the element is not reachable, use the alternative ID (Jira Cloud, next gen)
      if (!titleElement) {
        titleElement = document.querySelector('h1');
      }

      const title = escapeHtml(titleElement?.textContent.trim()) ?? '';

      const typeElement = document.getElementById('type-val');

      // Creating the container element
      const containerElement = document.createElement('div');

      containerElement.id = 'browser-extension-gitbranch__container';

      const devStatusPanel = isJiraCloud()
        ? document.querySelector(CLOUD_TARGET_SELECTOR) // cloud
        : document.getElementById('viewissue-devstatus-panel'); // onPremise

      if (!devStatusPanel) {
        logThis('Kein Ziel-Element gefunden, Abbruch.');
      } else {
        insertAfter(containerElement, devStatusPanel);
      }

      const prefixLabel = (prefix, showEmojis) =>
        showEmojis ? `${CONFIG.BRANCH_PREFIXES[prefix]} ${prefix}` : prefix;

      /**
       * Generate an Option list from defined prefixes
       * @returns {string} Option fields
       */
      window.prefixesSelectOptions = () => {
        let options = '';
        const { showEmojis } = getSettings();
        if (CONFIG.BRANCH_PREFIXES) {
          for (const prefix of Object.keys(CONFIG.BRANCH_PREFIXES)) {
            // "Bug" is the bug type identifier name in Jira for both languages (DE,EN)
            options += `<option value="${prefix}" ${prefix === 'fix' && typeElement?.textContent.trim() === 'Bug' ? 'selected' : ''}>${prefixLabel(prefix, showEmojis)}</option>`;
          }
        }
        return options;
      };

      /**
       * Updates the input field value with git checkout command
       * @param {string} prefix
       */
      window.updateGitCommand = (prefix) => {
        const elem = containerElement.querySelector(
          '#browser-extension-gitbranch__input',
        );
        // biome-ignore lint/correctness/noUndeclaredVariables: <explanation>
        elem.value = setGitCommand(prefix);
      };

      // TODO: maybe rename function so we don't need info what the function does ?

      /**
       * Copy the configured command, independent of the preview.
       */
      window.copyGitCommand = () => {
        const prefix =
          document.getElementById('browser-extension-gitbranch__select')
            ?.value || 'feature';
        const command = window.LeCheckoutSettings.buildCommand(
          getSettings(),
          window.getBranchName(prefix),
        );
        const copyWithSelection = () => {
          const previousFocus = document.activeElement;
          const buffer = document.createElement('textarea');
          buffer.className = 'le-checkout-copy-buffer';
          buffer.value = command;
          buffer.readOnly = true;
          containerElement.append(buffer);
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
            .writeText(command)
            .then(() => true, copyWithSelection);
        }
        return Promise.resolve(copyWithSelection());
      };

      /**
       * Format page title to fit GitHub branch name and add the prefix parameter
       * @param {string} prefix
       * @returns {string} formatted branch name
       */
      window.getBranchName = (prefix = 'feature') => {
        const customName = document
          .getElementById('browser-extension-gitbranch__custom-name')
          ?.value.trim();
        const name =
          getSettings().allowCustomName && customName ? customName : title;

        if (!name) {
          return '';
        }

        // Zuerst Umlaute ersetzen, dann weitere Ersetzungen
        const formattedBranchName = approveValidGitBranchName(
          replaceUmlauts(name)
            ?.toLowerCase()
            // no spaces or special characters
            .replace(/\W+/g, '-')
            // no double minus
            .replace(/-+/g, '-')
            // no starting minus
            .replace(/^-/, '')
            // no ending minus
            .replace(/-$/, ''),
        );

        return `${prefix}/${issueNumber}-${formattedBranchName}`;
      };

      /**
       * Set the git checkout command
       * @param {string} prefix
       * @returns {string} formatted GitHub command
       */
      window.setGitCommand = (prefix) => {
        // biome-ignore lint/correctness/noUndeclaredVariables: <explanation>
        const branch = getBranchName(prefix);
        return window.LeCheckoutSettings.buildDisplay(getSettings(), branch);
      };

      const initialPrefix =
        typeElement?.textContent.trim() === 'Bug' ? 'fix' : 'feature';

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
      const { allowCustomName, prefillTitle, showPreview } = getSettings();
      const controlsGrid = `
        <div class="le-checkout-grid" id="browser-extension-gitbranch__form">
          <div class="le-checkout-grid-select">
            <select id="browser-extension-gitbranch__select" data-i18n-aria-label="panel.type">
              ${window.prefixesSelectOptions()}
            </select>
            ${chevronIcon}
          </div>
          <div id="browser-extension-gitbranch__custom" class="le-checkout-grid-custom" ${allowCustomName ? '' : 'hidden'}>
            <input id="browser-extension-gitbranch__custom-name" type="text" value="${prefillTitle ? title : ''}" data-i18n-aria-label="panel.customName" data-i18n-placeholder="panel.customPlaceholder">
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
        </div>`;

      containerElement.insertAdjacentHTML(
        'afterbegin',
        `<details open class="le-checkout-details">
          <summary><span class="le-checkout-summary-icon">${chevronIcon}</span> <span data-i18n="panel.summary"></span></summary>
          ${controlsGrid}
        </details>`,
      );
      localize(containerElement, getSettings().language);
      window.updateGitCommand(initialPrefix);

      const selectElem = document.getElementById(
        'browser-extension-gitbranch__select',
      );
      if (selectElem) {
        selectElem.addEventListener('change', (event) => {
          window.updateGitCommand(event.target.value);
        });
      }

      const currentPrefix = () =>
        selectElem?.value ||
        (typeElement?.textContent.trim() === 'Bug' ? 'fix' : 'feature');

      const customNameInput = document.getElementById(
        'browser-extension-gitbranch__custom-name',
      );
      document
        .getElementById('browser-extension-gitbranch__custom-clear')
        ?.addEventListener('click', () => {
          if (customNameInput) {
            customNameInput.value = '';
            customNameInput.focus();
          }
          window.updateGitCommand(currentPrefix());
        });
      customNameInput?.addEventListener('input', () => {
        window.updateGitCommand(currentPrefix());
      });

      document.addEventListener('le-checkout-settings', () => {
        const { showEmojis, allowCustomName, showPreview, language } =
          getSettings();
        localize(containerElement, language);
        const customGroup = document.getElementById(
          'browser-extension-gitbranch__custom',
        );
        if (customGroup) {
          customGroup.hidden = !allowCustomName;
        }
        const preview = document.getElementById(
          'browser-extension-gitbranch__preview',
        );
        if (preview) {
          preview.hidden = !showPreview;
        }
        for (const option of selectElem?.options ?? []) {
          if (Object.hasOwn(CONFIG.BRANCH_PREFIXES, option.value)) {
            option.textContent = prefixLabel(option.value, showEmojis);
          }
        }
        window.updateGitCommand(currentPrefix());
      });

      const copyBtn = document.getElementById(
        'browser-extension-gitbranch__copy-btn',
      );
      if (copyBtn) {
        let resetTimer;
        copyBtn.addEventListener('click', async () => {
          if (!(await window.copyGitCommand())) {
            return;
          }
          clearTimeout(resetTimer);
          copyBtn.classList.add('is-copied');
          resetTimer = setTimeout(() => {
            copyBtn.classList.remove('is-copied');
          }, 1500);
        });
      }
    } else {
      TRYS++;
    }
  }, 100);
});
