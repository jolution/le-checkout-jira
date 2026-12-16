import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright-core';

let browser;
let context;

const XSS_TITLE =
  '<img src="x" onerror="window.__leCheckoutXss = true"><svg onload="window.__leCheckoutXss = true"></svg><script>window.__leCheckoutXss = true</script>';

const ISSUES = {
  '/browse/TEST-1': { key: 'TEST-1', title: 'Example issue' },
  // HTML-encoded in the fixture so the page renders the raw characters
  '/browse/TEST-2': {
    key: 'TEST-2',
    title: 'Fix (neu) &amp; &quot;Test&quot; &lt;b&gt;!',
  },
  // The DOM title may be stale or truncated; the REST API is the reliable source
  '/browse/TEST-4': {
    key: 'TEST-4',
    title: 'Crash',
    apiType: 'Bug',
    apiSummary: 'Crash on save',
  },
  '/browse/TEST-5': { key: 'TEST-5', title: 'Offline title', apiStatus: 500 },
  '/browse/TEST-6': {
    key: 'TEST-6',
    title: XSS_TITLE.replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;'),
    apiStatus: 500,
  },
  '/browse/TEST-7': {
    key: 'TEST-7',
    title: 'Harmless title',
    apiSummary: XSS_TITLE,
  },
};
const API_ISSUES = Object.fromEntries(
  Object.values(ISSUES).map(
    ({ key, apiType = 'Story', apiSummary, apiStatus = 200 }) => [
      key,
      {
        status: apiStatus,
        fields: {
          summary: apiSummary,
          issuetype: { name: apiType, subtask: false },
        },
      },
    ],
  ),
);
let issueApiDelay = 0;

before(async () => {
  const manifest = JSON.parse(
    await readFile(new URL('../manifest.json', import.meta.url), 'utf8'),
  );
  const contentStyles = manifest.content_scripts
    .flatMap(({ css }) => css ?? [])
    .map((path) => `<link rel="stylesheet" href="${path}">`)
    .join('');
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  context = await browser.newContext({ locale: 'de-DE' });
  await context.addInitScript(() => {
    const key = 'test-settings';
    const read = () => JSON.parse(localStorage.getItem(key) || '{}');
    window.chrome = {
      runtime: {
        getURL: (path) => `${location.origin}${path}`,
        getManifest: () => ({ version: '1.0.0' }),
      },
      storage: {
        sync: {
          get: async (defaults) => ({ ...defaults, ...read() }),
          set: async (settings) =>
            localStorage.setItem(
              key,
              JSON.stringify({ ...read(), ...settings }),
            ),
        },
        onChanged: {
          addListener: (listener) =>
            window.addEventListener('storage', (event) => {
              if (event.key === key) {
                listener({}, 'sync');
              }
            }),
        },
      },
    };
  });
  await context.route('http://jira.test/**', async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    const issue = ISSUES[pathname];
    const apiKey = pathname.match(/^\/rest\/api\/2\/issue\/([^/]+)$/)?.[1];
    if (apiKey && API_ISSUES[apiKey]) {
      await new Promise((resolve) => setTimeout(resolve, issueApiDelay));
      const { status, fields } = API_ISSUES[apiKey];
      await route.fulfill({
        status,
        contentType: 'application/json',
        body: JSON.stringify(status === 200 ? { fields } : {}),
      });
      return;
    }
    if (issue) {
      await route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html lang="en"><head>${contentStyles}</head><body>
          <h1 id="summary-val">${issue.title}</h1>
          <div id="viewissue-devstatus-panel"></div>
          <script>window.JIRA = { Issue: { getIssueId: () => 1, getIssueKey: () => '${issue.key}' } };</script>
          <script src="/components/content/inject.js"></script>
        </body></html>`,
      });
      return;
    }
    if (!pathname.startsWith('/components/') || pathname.includes('..')) {
      await route.abort();
      return;
    }
    const body = await readFile(new URL(`..${pathname}`, import.meta.url));
    const contentType = pathname.endsWith('.js')
      ? 'text/javascript'
      : pathname.endsWith('.html')
        ? 'text/html'
        : pathname.endsWith('.css')
          ? 'text/css'
          : pathname.endsWith('.json')
            ? 'application/json'
            : 'image/svg+xml';
    await route.fulfill({ contentType, body });
  });
});

after(async () => {
  await context?.close();
  await browser?.close();
});

test('should persist the emoji setting and update Jira without changing the selected prefix', async () => {
  const jira = await context.newPage();
  await jira.goto('http://jira.test/browse/TEST-1');
  const select = jira.locator('#browser-extension-gitbranch__select');
  await select.waitFor();
  assert.equal(
    await select.locator('option[value="feature"]').textContent(),
    '✨ feature',
  );
  await select.selectOption('fix');

  const options = await context.newPage();
  await options.goto('http://jira.test/components/options/options.html');
  const checkbox = options.locator('[name="showEmojis"]');
  assert.equal(await checkbox.isChecked(), true);
  await options.getByText('Git-Befehl', { exact: true }).click();
  await options.getByText('Nur Branch-Name', { exact: true }).click();
  assert.equal(await checkbox.isVisible(), true);
  await checkbox.uncheck();
  await options.locator('#saveBtn').click();
  await jira.waitForFunction(
    () =>
      document.querySelector(
        '#browser-extension-gitbranch__select option[value="fix"]',
      ).textContent === 'fix',
  );
  assert.equal(await select.inputValue(), 'fix');
  assert.equal(
    await jira.locator('#browser-extension-gitbranch__input').inputValue(),
    'TEST-1-example-issue',
  );

  await options.reload();
  await options.waitForFunction(
    () => !document.querySelector('[name="showEmojis"]').checked,
  );
  await jira.reload();
  await jira.waitForFunction(
    () =>
      document.querySelector(
        '#browser-extension-gitbranch__select option[value="feature"]',
      )?.textContent === 'feature',
  );

  // Cancel discards unsaved changes instead of resetting or saving anything
  await checkbox.check();
  await options.locator('#cancelBtn').click();
  await options.reload();
  await options.waitForFunction(
    () => !document.querySelector('[name="showEmojis"]').checked,
  );
  await jira.reload();
  await jira.waitForFunction(
    () =>
      document.querySelector(
        '#browser-extension-gitbranch__select option[value="feature"]',
      )?.textContent === 'feature',
  );
  await jira.close();
  await options.close();
});

test('should reflow the Jira code bar with its settings and keep the prefix when copying', async () => {
  const jira = await context.newPage();
  try {
    await jira.goto('http://jira.test/browse/TEST-1');
    const select = jira.locator('#browser-extension-gitbranch__select');
    const name = jira.locator('#browser-extension-gitbranch__custom-name');
    const preview = jira.locator('#browser-extension-gitbranch__preview');
    const output = jira.locator('#browser-extension-gitbranch__input');
    const copy = jira.locator('#browser-extension-gitbranch__copy-btn');
    const applySettings = (settings) =>
      jira.evaluate((settings) => {
        document.documentElement.dataset.leCheckoutSettings =
          JSON.stringify(settings);
        document.dispatchEvent(new CustomEvent('le-checkout-settings'));
      }, settings);

    await select.waitFor();
    await applySettings({ allowCustomName: true });
    await name.fill('Mein Branch');
    assert.equal(await output.inputValue(), 'TEST-1-mein-branch');
    assert.equal(
      await jira
        .locator('link[href="/components/content/content.css"]')
        .count(),
      1,
    );
    await jira.addStyleTag({
      content: `
        details form > div:is(:first-child, :has(input[readonly])) {
          padding-inline: 12px !important;
        }
        details form :is(input:not([readonly]), button) {
          max-block-size: 40px !important;
        }
      `,
    });
    const summary = jira.locator(
      '#browser-extension-gitbranch__container summary',
    );
    const heading = await summary.boundingBox();
    const prefix = await select.boundingBox();
    const field = await name.boundingBox();
    const button = await copy.boundingBox();
    const code = await output.boundingBox();
    assert.equal(prefix.x, heading.x);
    assert.equal(code.x, heading.x);
    assert.equal(code.x + code.width, button.x + button.width);
    assert.equal(field.x - (prefix.x + prefix.width), 10);
    assert.equal(button.x - (field.x + field.width), 10);
    assert.equal(field.y, prefix.y);
    assert.equal(button.y, prefix.y);
    assert.equal(field.height, prefix.height);
    assert.equal(button.height, prefix.height);
    assert.equal(code.height, prefix.height);
    assert.equal(prefix.y - (heading.y + heading.height), 14);
    assert.equal(code.y - (prefix.y + prefix.height), 12);

    await applySettings({ allowCustomName: false });
    assert.equal(await name.isVisible(), false);
    assert.equal(await output.inputValue(), 'TEST-1-example-issue');
    assert.equal((await preview.boundingBox()).y, (await copy.boundingBox()).y);
    await jira.setViewportSize({ width: 360, height: 640 });
    assert.ok((await preview.boundingBox()).y > (await copy.boundingBox()).y);
    const previewBox = await preview.boundingBox();
    assert.ok(previewBox.x + previewBox.width <= 360);

    await applySettings({ showPreview: false, commandFormat: 'checkout_only' });
    assert.equal(await preview.isVisible(), false);
    await select.selectOption('fix');
    const prefixBox = await select.boundingBox();
    const copyBox = await copy.boundingBox();
    assert.equal(copyBox.y, prefixBox.y);
    assert.ok(copyBox.x - (prefixBox.x + prefixBox.width) <= 12);
    await jira.evaluate(() => {
      // Exercise the fallback on Jira Server without a secure context.
      Object.defineProperty(navigator, 'clipboard', { value: undefined });
      document.execCommand = (action) => {
        window.copiedText = action === 'copy' && document.activeElement.value;
        return true;
      };
    });
    const widthBefore = (await copy.boundingBox()).width;
    await copy.click();
    await jira.waitForFunction(() =>
      document
        .getElementById('browser-extension-gitbranch__copy-btn')
        .classList.contains('is-copied'),
    );
    assert.equal(
      await copy.locator('.le-checkout-copy-done').isVisible(),
      true,
    );
    assert.equal(
      await copy.locator('.le-checkout-copy-default').isVisible(),
      false,
    );
    assert.equal((await copy.boundingBox()).width, widthBefore);
    assert.equal(
      await jira.evaluate(() => window.copiedText),
      'git checkout -b fix/TEST-1-example-issue',
    );
  } finally {
    await jira.close();
  }
});

test('should close options only after saving succeeds', async () => {
  const options = await context.newPage();
  await options.goto('http://jira.test/components/options/options.html');
  await options.evaluate(() => {
    window.closeCalls = 0;
    window.close = () => {
      window.closeCalls++;
    };
    window.chrome.storage.sync.set = () =>
      new Promise((resolve) => {
        window.finishSave = resolve;
      });
  });
  await options.locator('#saveBtn').click();
  await options.waitForFunction(() => window.finishSave);
  assert.equal(await options.evaluate(() => window.closeCalls), 0);
  await options.evaluate(() => window.finishSave());
  await options.waitForFunction(() => window.closeCalls === 1);

  await options.evaluate(() => {
    window.closeCalls = 0;
    window.chrome.storage.sync.set = () =>
      Promise.reject(new Error('storage error'));
  });
  await options.locator('#saveBtn').click();
  await options.waitForFunction(
    () =>
      document.getElementById('saveLabel').textContent ===
      'Speichern fehlgeschlagen',
  );
  assert.equal(await options.evaluate(() => window.closeCalls), 0);

  await options.getByText('Branches', { exact: true }).click();
  await options.selectOption('#baseBranch', 'custom');
  await options.locator('#saveBtn').click();
  assert.equal(
    await options.locator('#customBaseBranchError').isVisible(),
    true,
  );
  assert.equal(await options.evaluate(() => window.closeCalls), 0);
  await options.close();
});

const openFrenchOptions = async () => {
  const page = await context.newPage();
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'languages', { value: ['it', 'fr-CA'] });
    window.close = () => {
      // Prevent the options page from closing during the test.
    };
  });
  await page.goto('http://jira.test/components/options/options.html');
  return page;
};
const savedSettings = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('test-settings')));

test('should default to the browser language and persist a manual choice', async () => {
  const page = await openFrenchOptions();
  await page.evaluate(() => localStorage.removeItem('test-settings'));
  await page.reload();
  const language = page.locator('#language');
  const saveLabel = page.locator('#saveLabel');
  await page.waitForFunction(
    () => document.getElementById('saveLabel').textContent === 'Enregistrer',
  );
  assert.equal(await language.inputValue(), 'fr');
  assert.deepEqual(await language.locator('option').allTextContents(), [
    '🌐 DE',
    '🌐 EN',
    '🌐 FR',
  ]);
  await page.locator('#saveBtn').click();
  assert.equal((await savedSettings(page)).language, 'fr');

  const jira = await context.newPage();
  await jira.goto('http://jira.test/browse/TEST-1');
  await jira.getByRole('button', { name: 'Copier', exact: true }).waitFor();
  await page.selectOption('#language', 'en');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await jira.getByRole('button', { name: 'Copy', exact: true }).waitFor();
  await jira.reload();
  await jira.getByRole('button', { name: 'Copy', exact: true }).waitFor();
  await jira.close();

  await page.reload();
  assert.equal(await language.inputValue(), 'en');
  assert.equal(await saveLabel.innerText(), 'Save');
  await page.selectOption('#language', 'de');
  await page.getByRole('button', { name: 'Speichern', exact: true }).click();
  await page.reload();
  assert.equal(await language.inputValue(), 'de');
  assert.equal(await saveLabel.innerText(), 'Speichern');
  await page.evaluate(() => localStorage.removeItem('test-settings'));
  await page.close();
});

test('should keep French footer links and buttons on one row at popup width', async () => {
  const page = await openFrenchOptions();
  await page.setViewportSize({ width: 640, height: 600 });
  const links = await page.locator('.footer-left').boundingBox();
  const buttons = await page.locator('.footer-right').boundingBox();
  assert.ok(
    buttons.y < links.y + links.height && links.y < buttons.y + buttons.height,
  );
  await page.close();
});

test('should close the options tab after saving and keep the popup layout scrollable', async () => {
  const options = await context.newPage();
  await options.setViewportSize({ width: 640, height: 600 });
  await options.goto('http://jira.test/components/options/options.html');
  await options.evaluate(() => {
    for (const section of document.querySelectorAll('details')) {
      section.open = true;
    }
  });
  assert.equal(await options.locator('#version').count(), 0);
  assert.equal(
    await options
      .getByRole('link', { name: 'Contribute' })
      .getAttribute('href'),
    'https://github.com/jolution/le-checkout-jira?tab=contributing-ov-file#contributing',
  );
  assert.equal(
    await options.evaluate(
      () =>
        document.documentElement.scrollHeight > window.innerHeight &&
        getComputedStyle(document.querySelector('.sections')).flexDirection ===
          'column',
    ),
    true,
  );
  await options.selectOption('#baseBranch', 'custom');
  await options.locator('#saveBtn').click();
  assert.equal(
    await options.evaluate(
      () => document.documentElement.scrollHeight > window.innerHeight,
    ),
    true,
  );

  await options.selectOption('#baseBranch', 'main');
  await options.evaluate(() => {
    window.removedTab = null;
    window.chrome.tabs = {
      getCurrent: async () => ({ id: 7 }),
      remove: (id) => {
        window.removedTab = id;
        return Promise.resolve();
      },
    };
  });
  await options.locator('#saveBtn').click();
  await options.waitForFunction(() => window.removedTab === 7);
  await options.close();
});

const openJiraAndOptions = async (stored = {}) => {
  const jira = await context.newPage();
  await jira.goto('http://jira.test/browse/TEST-1');
  await jira.evaluate((stored) => {
    localStorage.setItem('test-settings', JSON.stringify(stored));
  }, stored);
  await jira.reload();
  await jira.locator('#browser-extension-gitbranch__select').waitFor();
  const options = await context.newPage();
  await options.goto('http://jira.test/components/options/options.html');
  await options.evaluate(() => {
    window.close = () => undefined;
    for (const details of document.querySelectorAll('details')) {
      details.open = true;
    }
  });
  return { jira, options };
};

const preview = (jira) =>
  jira.locator('#browser-extension-gitbranch__input').inputValue();

const waitForPreview = (jira, expected) =>
  jira.waitForFunction(
    (expected) =>
      document.getElementById('browser-extension-gitbranch__input').value ===
      expected,
    expected,
  );

const BRANCH = 'feature/TEST-1-example-issue';
const FULL = { frontendDisplay: 'full_command' };
const frSummary = JSON.parse(
  await readFile(
    new URL('../components/locales/fr.json', import.meta.url),
    'utf8',
  ),
)['panel.summary'];

const optionCases = [
  {
    name: 'should show the full command after disabling "branch only"',
    change: (options) => options.locator('[name="branchOnly"]').uncheck(),
    verify: (jira) =>
      waitForPreview(
        jira,
        `git checkout main && git pull origin main && git checkout -b ${BRANCH}`,
      ),
  },
  {
    name: 'should use the selected base branch',
    stored: FULL,
    change: (options) => options.locator('#baseBranch').selectOption('develop'),
    verify: (jira) =>
      waitForPreview(
        jira,
        `git checkout develop && git pull origin develop && git checkout -b ${BRANCH}`,
      ),
  },
  {
    name: 'should use a custom base branch',
    stored: FULL,
    change: async (options) => {
      await options.locator('#baseBranch').selectOption('custom');
      await options.locator('#customBaseBranch').fill('release/v2');
    },
    verify: (jira) =>
      waitForPreview(
        jira,
        `git checkout release/v2 && git pull origin release/v2 && git checkout -b ${BRANCH}`,
      ),
  },
  {
    name: 'should build a Windows PowerShell command',
    stored: FULL,
    change: (options) =>
      options.locator('[name="shell"]').selectOption('powershell'),
    verify: (jira) =>
      waitForPreview(
        jira,
        `git checkout main; if ($?) { git pull origin main }; if ($?) { git checkout -b ${BRANCH} }`,
      ),
  },
  {
    name: 'should show only the checkout command',
    stored: FULL,
    change: (options) =>
      options.getByText('Nur Checkout', { exact: true }).click(),
    verify: (jira) => waitForPreview(jira, `git checkout -b ${BRANCH}`),
  },
  {
    name: 'should show only the branch name',
    stored: FULL,
    change: (options) =>
      options.getByText('Nur Branch-Name', { exact: true }).click(),
    verify: (jira) => waitForPreview(jira, BRANCH),
  },
  {
    name: 'should hide the preview field',
    change: (options) => options.locator('[name="showPreview"]').uncheck(),
    verify: (jira) =>
      jira
        .locator('#browser-extension-gitbranch__preview')
        .waitFor({ state: 'hidden' }),
  },
  {
    name: 'should show the custom name field and use its value',
    change: (options) => options.locator('[name="allowCustomName"]').check(),
    verify: async (jira) => {
      const name = jira.locator('#browser-extension-gitbranch__custom-name');
      await name.waitFor();
      await name.fill('Mein Branch');
      assert.equal(await preview(jira), 'TEST-1-mein-branch');
    },
  },
  {
    name: 'should prefill the custom name with the ticket title',
    stored: { allowCustomName: true },
    change: (options) => options.locator('[name="prefillTitle"]').check(),
    verify: async (jira) => {
      // The field value is only rendered once, so the panel needs a reload.
      await jira.reload();
      const name = jira.locator('#browser-extension-gitbranch__custom-name');
      await name.waitFor();
      assert.equal(await name.inputValue(), 'Example issue');
    },
  },
  {
    name: 'should translate the panel into the selected language',
    stored: { language: 'de' },
    change: (options) => options.locator('#language').selectOption('fr'),
    verify: (jira) =>
      jira.waitForFunction(
        (expected) =>
          document.querySelector('[data-i18n="panel.summary"]')?.textContent ===
          expected,
        frSummary,
      ),
  },
];

for (const { name, stored, change, verify } of optionCases) {
  test(name, async () => {
    const { jira, options } = await openJiraAndOptions(stored);
    try {
      await change(options);
      await options.locator('#saveBtn').click();
      await verify(jira);
    } finally {
      await jira.close();
      await options.close();
    }
  });
}

const openIssue = async (path, stored) => {
  const jira = await context.newPage();
  await jira.goto(`http://jira.test${path}`);
  await jira.evaluate((stored) => {
    localStorage.setItem('test-settings', JSON.stringify(stored));
  }, stored);
  await jira.reload();
  await jira.locator('#browser-extension-gitbranch__select').waitFor();
  return jira;
};

test('should build the branch from the raw Jira title, not its HTML-escaped form', async () => {
  const jira = await openIssue('/browse/TEST-2', {});
  try {
    assert.equal(await preview(jira), 'TEST-2-fix-neu-test-b');
  } finally {
    await jira.close();
  }
});

test('should prefill the custom name with the raw Jira title', async () => {
  const jira = await openIssue('/browse/TEST-2', {
    allowCustomName: true,
    prefillTitle: true,
  });
  try {
    assert.equal(
      await jira
        .locator('#browser-extension-gitbranch__custom-name')
        .inputValue(),
      'Fix (neu) & "Test" <b>!',
    );
  } finally {
    await jira.close();
  }
});

const assertTitleRenderedAsText = async (jira) => {
  const customName = jira.locator('#browser-extension-gitbranch__custom-name');
  await jira.waitForFunction(
    (title) =>
      document.querySelector('#browser-extension-gitbranch__custom-name')
        ?.value === title,
    XSS_TITLE,
  );
  assert.equal(await customName.inputValue(), XSS_TITLE);
  const panel = jira.locator('#browser-extension-gitbranch__container');
  assert.equal(
    await panel.locator('img, script, [onerror], [onload]').count(),
    0,
  );
  // Give a wrongly parsed image time to fire its error handler
  await jira.waitForTimeout(300);
  assert.equal(await jira.evaluate(() => window.__leCheckoutXss), undefined);
};

test('should render HTML in the Jira page title as text, not markup', async () => {
  const jira = await openIssue('/browse/TEST-6', {
    allowCustomName: true,
    prefillTitle: true,
  });
  try {
    await assertTitleRenderedAsText(jira);
  } finally {
    await jira.close();
  }
});

test('should render HTML in the Jira REST summary as text, not markup', async () => {
  const jira = await openIssue('/browse/TEST-7', {
    allowCustomName: true,
    prefillTitle: true,
  });
  try {
    await assertTitleRenderedAsText(jira);
  } finally {
    await jira.close();
  }
});

test('should not leak panel functions onto the Jira window', async () => {
  const jira = await openIssue('/browse/TEST-1', {});
  try {
    const leaked = await jira.evaluate(() =>
      [
        'prefixesSelectOptions',
        'updateGitCommand',
        'copyGitCommand',
        'getBranchName',
        'setGitCommand',
        'LeCheckoutSettings',
      ].filter((name) => name in window),
    );
    assert.deepEqual(leaked, []);
  } finally {
    await jira.close();
  }
});

test('should re-mount the panel when Jira navigates to another issue without reload', async () => {
  const jira = await openIssue('/browse/TEST-1', {});
  try {
    await jira.evaluate(() => {
      history.pushState({}, '', '/browse/TEST-3');
      window.JIRA.Issue.getIssueKey = () => 'TEST-3';
      document.getElementById('summary-val').textContent = 'Second issue';
    });
    await jira.waitForFunction(() =>
      document
        .querySelector('#browser-extension-gitbranch__input')
        ?.value.startsWith('TEST-3'),
    );
    assert.equal(await preview(jira), 'TEST-3-second-issue');
    assert.equal(
      await jira.locator('#browser-extension-gitbranch__container').count(),
      1,
    );
  } finally {
    await jira.close();
  }
});

test('should mount the panel when the target element renders late', async () => {
  const jira = await context.newPage();
  try {
    await jira.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => {
        const target = document.getElementById('viewissue-devstatus-panel');
        target.remove();
        setTimeout(() => document.body.append(target), 11000);
      });
    });
    await jira.goto('http://jira.test/browse/TEST-1');
    await jira
      .locator('#browser-extension-gitbranch__select')
      .waitFor({ timeout: 15000 });
  } finally {
    await jira.close();
  }
});

const selectedPrefix = (jira) =>
  jira.locator('#browser-extension-gitbranch__select').inputValue();

test('should preselect fix for bugs detected via the Jira REST API', async () => {
  const jira = await openIssue('/browse/TEST-4', {});
  try {
    await jira.waitForFunction(
      () =>
        document.querySelector('#browser-extension-gitbranch__select')
          ?.value === 'fix',
    );
    assert.equal(await selectedPrefix(jira), 'fix');
  } finally {
    await jira.close();
  }
});

test('should keep the prefix the user picked before the issue type arrives', async () => {
  issueApiDelay = 1000;
  const jira = await openIssue('/browse/TEST-4', {});
  try {
    await jira.selectOption('#browser-extension-gitbranch__select', 'docs');
    await jira.waitForTimeout(1500);
    assert.equal(await selectedPrefix(jira), 'docs');
  } finally {
    issueApiDelay = 0;
    await jira.close();
  }
});

test('should use the summary from the Jira REST API for the branch name', async () => {
  const jira = await openIssue('/browse/TEST-4', {});
  try {
    await jira.waitForFunction(
      () =>
        document.querySelector('#browser-extension-gitbranch__input')?.value ===
        'TEST-4-crash-on-save',
    );
  } finally {
    await jira.close();
  }
});

test('should keep the DOM title when the Jira REST API fails', async () => {
  const jira = await openIssue('/browse/TEST-5', {});
  try {
    await jira.waitForTimeout(500);
    assert.equal(await preview(jira), 'TEST-5-offline-title');
    assert.equal(await selectedPrefix(jira), 'feature');
  } finally {
    await jira.close();
  }
});

test('should keep a custom name the user typed before the summary arrives', async () => {
  issueApiDelay = 1000;
  const jira = await openIssue('/browse/TEST-4', {
    allowCustomName: true,
    prefillTitle: true,
  });
  try {
    await jira.fill('#browser-extension-gitbranch__custom-name', 'My name');
    await jira.waitForTimeout(1500);
    assert.equal(await preview(jira), 'TEST-4-my-name');
  } finally {
    issueApiDelay = 0;
    await jira.close();
  }
});
