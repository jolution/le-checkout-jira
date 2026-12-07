/**
 * @fileOverview This file contains the JavaScript code for the Git Branch extension.
 * @module GitBranchExtension
 * @description This script enhances Jira pages by adding functionality related to Git branches.
 * @license Definition can be found in the LICENSE file.
 *
 * @author Julian Kasimir, Jochen Simon
 */

import CONFIG from '../config.js';
import TRANSLATION from './language.js';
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
        ? document.getElementById('jira-issue-header-actions') // cloud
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
        const elem = document.getElementById(
          'browser-extension-gitbranch__input',
        );
        // biome-ignore lint/correctness/noUndeclaredVariables: <explanation>
        elem.value = setGitCommand(prefix);
      };

      // TODO: maybe rename function so we don't need info what the function does ?

      /**
       * Copy the content of the input field
       */
      window.copyGitCommand = () => {
        const elem = document.getElementById(
          'browser-extension-gitbranch__input',
        );
        const prefix =
          document.getElementById('browser-extension-gitbranch__select')
            ?.value || 'feature';
        const command = window.LeCheckoutSettings.buildCommand(
          getSettings(),
          window.getBranchName(prefix),
        );
        navigator.clipboard.writeText(command).catch(() => {
          elem.select();
          document.execCommand('copy');
        });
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

      const cloudCopyIcon = `<span aria-hidden="true" class="css-1f7zkuy" style="--icon-primary-color: currentColor; --icon-secondary-color: #FFFFFF;"><svg width="24" height="24" viewBox="0 0 24 24" role="presentation"><g fill="currentColor"><path d="M10 19h8V8h-8v11zM8 7.992C8 6.892 8.902 6 10.009 6h7.982C19.101 6 20 6.893 20 7.992v11.016c0 1.1-.902 1.992-2.009 1.992H10.01A2.001 2.001 0 018 19.008V7.992z"></path><path d="M5 16V4.992C5 3.892 5.902 3 7.009 3H15v13H5zm2 0h8V5H7v11z"></path></g></svg></span>`;
      const onPremiseCopyIcon = `<span class="aui-icon aui-icon-small aui-iconfont-copy icon-copy"></span>`;

      const initialPrefix =
        typeElement?.textContent.trim() === 'Bug' ? 'fix' : 'feature';

      const controlsGrid = (copyIcon) => `
        <form class="aui le-checkout-grid" id="browser-extension-gitbranch__form">
          <label for="browser-extension-gitbranch__select" class="visually-hidden">
            ${TRANSLATION.TYPE} (${TRANSLATION.REQUIRED})
          </label>
          <select id="browser-extension-gitbranch__select" class="aui-button le-checkout-grid-select">
            <option hidden disabled value>${TRANSLATION.SELECT_PROMPT}</option>
            ${window.prefixesSelectOptions()}
          </select>
          <div id="browser-extension-gitbranch__custom" class="le-checkout-grid-custom" ${getSettings().allowCustomName ? '' : 'hidden'}>
            <input id="browser-extension-gitbranch__custom-name" class="text long-field" type="text" value="${getSettings().prefillTitle ? title : ''}" placeholder="${TRANSLATION.CUSTOM_NAME_PLACEHOLDER}" aria-label="${TRANSLATION.CUSTOM_NAME}">
            <button type="button" id="browser-extension-gitbranch__custom-clear" class="le-checkout-grid-clear" aria-label="${TRANSLATION.CLEAR}" title="${TRANSLATION.CLEAR}">×</button>
          </div>
          <input id="browser-extension-gitbranch__input" class="text long-field le-checkout-grid-output" readonly="readonly" ${getSettings().showPreview ? '' : 'hidden'} aria-label="${TRANSLATION.COPY_GIT_COMMAND}" value="${window.setGitCommand(initialPrefix)}">
          <button type="button" class="aui-button aui-button-primary le-checkout-grid-copy" id="browser-extension-gitbranch__copy-btn">
            ${copyIcon} ${TRANSLATION.COPY_BUTTON_TEXT}
          </button>
        </form>`;

      // TODO: extract to separate files and export ?
      const cloudContent = `
				<details open class="jira-cloud-details">
				    <summary aria-label="Details">${TRANSLATION.COPY_GIT_COMMAND}</summary>
						<div>
							${controlsGrid(cloudCopyIcon)}
						</div>
                </details>`;

      const onPromiseContent = `
				<div id="gitbranch-devstatus" class="module toggle-wrap">
					<div id="gitbranch-devstatus_heading" class="mod-header">
						<button class="aui-button toggle-title" aria-label="Gitbranch" aria-controls="gitbranch-devstatus" aria-expanded="false">
							<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14">
								<g fill="none" fill-rule="evenodd">
									<path d="M3.29175 4.793c-.389.392-.389 1.027 0 1.419l2.939 2.965c.218.215.5.322.779.322s.556-.107.769-.322l2.93-2.955c.388-.392.388-1.027 0-1.419-.389-.392-1.018-.392-1.406 0l-2.298 2.317-2.307-2.327c-.194-.195-.449-.293-.703-.293-.255 0-.51.098-.703.293z" fill="#344563">
									</path>
								</g>
							</svg>
						</button>
						<h4 class="toggle-title" id="gitbranch-devstatus-label">
							${TRANSLATION.COPY_GIT_COMMAND}
						</h4>
						<ul class="ops"></ul>
					</div>
					<div class="mod-content">
						<div class="message-container">
							${controlsGrid(onPremiseCopyIcon)}
						</div>
					</div>
				</div>`;

      const container = isJiraCloud() ? cloudContent : onPromiseContent;
      containerElement.insertAdjacentHTML('afterbegin', container);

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
        .getElementById('browser-extension-gitbranch__form')
        ?.addEventListener('submit', (event) => {
          event.preventDefault();
        });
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
        const { showEmojis, allowCustomName, showPreview } = getSettings();
        const customGroup = document.getElementById(
          'browser-extension-gitbranch__custom',
        );
        if (customGroup) {
          customGroup.hidden = !allowCustomName;
        }
        const previewInput = document.getElementById(
          'browser-extension-gitbranch__input',
        );
        if (previewInput) {
          previewInput.hidden = !showPreview;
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
        copyBtn.addEventListener('click', () => {
          window.copyGitCommand();
        });
      }
    } else {
      TRYS++;
    }
  }, 100);
});
