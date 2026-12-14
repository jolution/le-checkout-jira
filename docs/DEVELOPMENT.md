# Local development

## Build and load the extension

1. Clone the repository with GitHub CLI:
   `gh repo clone jolution/le-checkout-jira`
2. Navigate into the project directory and build the extension:
   ```bash
   npm install && npm run build
   ```
3. Open the Extension Management page by navigating to `chrome://extensions`.
4. Enable Developer Mode by clicking the toggle switch next to **Developer mode**.
5. Click the **LOAD UNPACKED** button and select the extension directory named `dist`.
6. Open a Jira ticket directly (Jira Cloud `*.atlassian.net/browse/...` or Jira On-Premise `.../browse/...`). On the right sidebar you will find the extension.

To test in Firefox, run `npm run firefox:run` (builds the extension and starts Firefox with it loaded).

For local development, start **Watch dist** in VS Code or run `npm run build:watch` in a separate terminal. It builds once on startup and rebuilds `dist/` when `components/`, `public/icons/`, or `manifest.json` changes. Firefox reloads the extension automatically while `firefox:run` is active. In Chrome, click **Reload** for the extension on `chrome://extensions`.

## Update an unpacked Chrome build

1. Pull the latest changes and rebuild: `git pull && npm run build`.
2. Open the Extension Management page by navigating to `chrome://extensions`.
3. Click the **Reload** button.

## Tests

Run unit tests with `npm test`. Run the browser integration test with
`npm run test:browser` (requires Google Chrome).

Run `npm run test:e2e` to build the release ZIP and install it in headless
Google Chrome and Firefox. Local HTTPS fixtures for Jira On-Premise and Jira
Cloud verify panel injection and branch generation; a further test checks that
options are saved in real extension storage. The fixtures only mimic the Jira
DOM, so test changes to Jira's markup manually. Install current versions of
both browsers and have `openssl` and `unzip` on your `PATH`. Selenium Manager
resolves geckodriver and may need network access on the first run. No Jira
account is needed. The `e2e` GitHub workflow runs these tests on every pull
request.

## Translations

Translations for the options page, validation messages and Jira panel live in [components/locales](../components/locales). Keep the same keys in all three JSON files; change their values to edit the wording.

## 🗺️ Roadmap

### 🔄 Shared Library: Unifying LeCheckout for Jira & GitHub

We’re currently working on extracting a **shared library** to unify the core logic of [LeCheckout for Jira](https://github.com/jolution/le-checkout-jira) and [LeCheckout for GitHub](https://github.com/jolution/le-checkout-github). This step will help us streamline development, reduce duplication, and ensure consistent behavior across both extensions.
Once the shared library is in place, the **GitHub version** will be updated to match the improved logic already available in the **Jira version**.

### 🚀 Upcoming Features

- [x] Logo and CI design
- [x] Rollout to Chrome Web Store
- [x] Firefox extension version in Firefox Add-ons
- [x] Design the popup Component
- [x] Setup option to toggle emojis
- [x] Custom title inputs (Community request)
- [x] Configurable base branch and git command format
- [ ] Optional Jira On-Premise domains (pending value check and technical spike, see [ADR 0001](decisions/0001-optional-jira-on-premise-domains.md))
- [ ] Subtask handling
- [ ] Optimized design for Jira On-Premise and Jira Cloud
- [ ] Integration into the popup variant of the ticket
- [ ] Setup option to hide specific branch prefixes
- [ ] Shared library for LeCheckout for Jira and GitHub
- [ ] Add Azure DevOps support
- [ ] Add GitLab support

### ⚙️ Tech Stack Upgrade: Preparing for v2.0

The current codebase is more of a PoC (proof of concept), and while it served us well to validate the idea, we’re now preparing for a more robust and scalable **2.0 release**.

For this next version, we plan to rebuild the extensions using a **modern frontend framework** to improve maintainability, performance, and developer experience.

This will allow us to:

- Streamline the UI and make it more modular
- Set a solid foundation for cross-platform extension development

We’re excited about what’s ahead!
