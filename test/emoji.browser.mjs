import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright-core';

let browser;
let context;

before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  context = await browser.newContext();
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
    if (pathname === '/browse/TEST-1') {
      await route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html lang="en"><head></head><body>
          <h1 id="summary-val">Example issue</h1><span id="type-val">Story</span>
          <div id="viewissue-devstatus-panel"></div>
          <script>window.JIRA = { Issue: { getIssueId: () => 1, getIssueKey: () => 'TEST-1' } };</script>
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
          : 'image/svg+xml';
    await route.fulfill({ contentType, body });
  });
});

after(async () => {
  await context?.close();
  await browser?.close();
});

test('emoji setting persists and updates Jira without changing the selected prefix', async () => {
  const jira = await context.newPage();
  await jira.goto('http://jira.test/browse/TEST-1');
  const select = jira.locator('#browser-extension-gitbranch__select');
  await select.waitFor();
  assert.equal(
    await select.locator('option[value="feature"]').textContent(),
    '🍕 feature',
  );
  await select.selectOption('fix');
  const command = await jira
    .locator('#browser-extension-gitbranch__input')
    .inputValue();

  const options = await context.newPage();
  await options.goto('http://jira.test/components/options/options.html');
  const checkbox = options.locator('[name="showEmojis"]');
  assert.equal(await checkbox.isChecked(), true);
  await options.getByText('Git-Befehl', { exact: true }).click();
  await options.getByText('Nur Branch-Name', { exact: true }).click();
  await options.getByText('Optik im Frontend', { exact: true }).click();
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
    'fix/TEST-1-example-issue',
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

  await options.locator('#resetBtn').click();
  await jira.waitForFunction(
    () =>
      document.querySelector(
        '#browser-extension-gitbranch__select option[value="feature"]',
      ).textContent === '🍕 feature',
  );
  assert.equal(await checkbox.isChecked(), true);
  assert.equal(
    await jira.locator('#browser-extension-gitbranch__input').inputValue(),
    command.replace('fix/', 'feature/'),
  );
  await jira.close();
  await options.close();
});

test('options close only after saving succeeds', async () => {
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

test('options tab closes after saving and popup layout remains scrollable', async () => {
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
    'https://github.com/jolution/le-checkout-jira',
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
