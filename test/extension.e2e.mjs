import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:https';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after, before, test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import { Builder } from 'selenium-webdriver';
import firefox from 'selenium-webdriver/firefox.js';

const CLOUD_HOST = 'le-checkout-e2e.atlassian.net';
const { version } = JSON.parse(await readFile('manifest.json', 'utf8'));
const releaseZip = resolve(`release/lecheckout_jira-${version}.zip`);

const fixtures = {
  '/browse/TEST-1': `<!doctype html><meta charset="utf-8">
<h1 id="summary-val">Example issue</h1>
<div id="viewissue-devstatus-panel"></div>
<script>window.JIRA = { Issue: { getIssueId: () => 1, getIssueKey: () => 'TEST-1' } };</script>`,
  // Jira Cloud renders the sidebar after the page load and has no issue id on JIRA.Issue.
  '/jira/browse/CLOUD-7': `<!doctype html><meta charset="utf-8">
<h1>Cloud issue</h1>
<script>
  window.JIRA = { Issue: { getIssueId: () => null, getIssueKey: () => null } };
  setTimeout(() => {
    const sidebar = document.createElement('div');
    sidebar.dataset.testid = 'work-item-layout.layout-sidebar.reorder-section.details';
    document.body.append(sidebar);
  }, 500);
</script>`,
};
// Jira Cloud serves the REST API at the root; every other path under /jira/ is the SPA shell
const CLOUD_API = {
  '/rest/api/2/issue/CLOUD-7': {
    fields: {
      summary: 'Cloud bug',
      issuetype: { name: 'Bug', subtask: false },
    },
  },
};

const scenarios = [
  {
    name: 'Jira On-Premise',
    host: '127.0.0.1',
    path: '/browse/TEST-1',
    branch: 'TEST-1-example-issue',
    prefix: 'feature',
  },
  {
    name: 'Jira Cloud',
    host: CLOUD_HOST,
    path: '/jira/browse/CLOUD-7',
    branch: 'CLOUD-7-cloud-bug',
    prefix: 'fix',
  },
];

let dir;
let unpacked;
let server;
let port;

before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'le-checkout-e2e-'));
  unpacked = join(dir, 'unpacked');
  execFileSync('unzip', ['-q', releaseZip, '-d', unpacked]);
  const key = join(dir, 'key.pem');
  const cert = join(dir, 'cert.pem');
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-nodes',
      '-days',
      '1',
      '-subj',
      '/CN=localhost',
      '-keyout',
      key,
      '-out',
      cert,
    ],
    { stdio: 'pipe' },
  );
  server = createServer(
    {
      key: await readFile(key),
      cert: await readFile(cert),
    },
    (request, response) => {
      const { pathname } = new URL(request.url, 'https://localhost');
      if (CLOUD_API[pathname]) {
        response.writeHead(200, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify(CLOUD_API[pathname]));
        return;
      }
      if (pathname.startsWith('/jira/') && !fixtures[pathname]) {
        response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        response.end('<!doctype html><title>Jira</title>');
        return;
      }
      const body = fixtures[pathname];
      if (!body) {
        response.writeHead(404).end();
        return;
      }
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      response.end(body);
    },
  );
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  port = server.address().port;
});

after(async () => {
  server?.close();
  await rm(dir, { recursive: true, force: true });
});

async function waitFor(read, expected) {
  const deadline = Date.now() + 10_000;
  let actual;
  do {
    actual = await read();
    if (actual === expected) {
      return;
    }
    await delay(100);
  } while (Date.now() < deadline);
  assert.equal(actual, expected);
}

async function openChrome(t) {
  const context = await chromium.launchPersistentContext(
    join(dir, `chrome-${Date.now()}`),
    {
      channel: 'chrome',
      headless: true,
      ignoreHTTPSErrors: true,
      ignoreDefaultArgs: ['--disable-extensions'],
      args: [
        '--enable-unsafe-extension-debugging',
        `--host-resolver-rules=MAP ${CLOUD_HOST} 127.0.0.1`,
      ],
    },
  );
  t.after(() => context.close());
  const jiraPage = await context.newPage();
  let page = jiraPage;
  const cdp = await context.browser().newBrowserCDPSession();
  await cdp.send('Extensions.loadUnpacked', { path: unpacked });
  return {
    goto: (url) => page.goto(url),
    run: (fn) => page.evaluate(fn),
    openOptionsTab: async () => {
      page = await context.newPage();
    },
    returnToJira: () => {
      page = jiraPage;
    },
  };
}

async function openFirefox(t) {
  const options = new firefox.Options()
    .addArguments('-headless')
    .setPreference('network.dns.localDomains', CLOUD_HOST);
  options.setAcceptInsecureCerts(true);
  const driver = await new Builder()
    .forBrowser('firefox')
    .setFirefoxService(
      new firefox.ServiceBuilder().addArguments('--allow-system-access'),
    )
    .setFirefoxOptions(options)
    .build();
  t.after(() => driver.quit());
  await driver.installAddon(releaseZip, true);
  const jiraTab = await driver.getWindowHandle();
  return {
    goto: async (url) => {
      if (!url.startsWith('moz-extension:')) {
        return driver.get(url);
      }
      // WebDriver refuses extension URLs, so load the options page from the privileged browser context.
      await driver.setContext(firefox.Context.CHROME);
      try {
        await driver.executeScript((target) => {
          gBrowser.selectedBrowser.loadURI(Services.io.newURI(target), {
            triggeringPrincipal:
              Services.scriptSecurityManager.getSystemPrincipal(),
          });
        }, url);
      } finally {
        await driver.setContext(firefox.Context.CONTENT);
      }
      await driver.wait(
        async () => (await driver.getCurrentUrl()) === url,
        10_000,
      );
    },
    run: (fn) => driver.executeScript(fn),
    openOptionsTab: () => driver.switchTo().newWindow('tab'),
    returnToJira: () => driver.switchTo().window(jiraTab),
  };
}

const branchValue = () =>
  document.querySelector('#browser-extension-gitbranch__input')?.value ?? null;
const selectedPrefix = () =>
  document.querySelector('#browser-extension-gitbranch__select')?.value ?? null;
const fixLabel = () =>
  document.querySelector(
    '#browser-extension-gitbranch__select option[value="fix"]',
  )?.textContent ?? null;

for (const [browserName, open] of [
  ['Chrome', openChrome],
  ['Firefox', openFirefox],
]) {
  for (const { name, host, path, branch, prefix } of scenarios) {
    test(`should inject the panel from the release ZIP in ${browserName} + ${name}`, async (t) => {
      const browser = await open(t);
      await browser.goto(`https://${host}:${port}${path}`);
      await waitFor(() => browser.run(branchValue), branch);
      await waitFor(() => browser.run(selectedPrefix), prefix);
    });
  }

  test(`should save options in extension storage in ${browserName}`, async (t) => {
    const browser = await open(t);
    const jira = `https://127.0.0.1:${port}/browse/TEST-1`;
    await browser.goto(jira);
    await waitFor(() => browser.run(branchValue), 'TEST-1-example-issue');
    assert.notEqual(await browser.run(fixLabel), 'fix');
    const script = await browser.run(
      () =>
        document.querySelector('script[src$="/components/content/content.js"]')
          .src,
    );
    // Saving closes the options tab, so open it next to the Jira tab.
    await browser.openOptionsTab();
    await browser.goto(
      new URL('/components/options/options.html', script).href,
    );
    await waitFor(
      () =>
        browser.run(
          () => document.querySelector('[name="showEmojis"]')?.checked ?? null,
        ),
      true,
    );
    await browser.run(() => {
      document.querySelector('[name="showEmojis"]').click();
      document.querySelector('#saveBtn').click();
    });
    await browser.returnToJira();
    await browser.goto(jira);
    await waitFor(() => browser.run(fixLabel), 'fix');
  });
}
