![Banner](https://github.com/jolution/le-checkout-jira/blob/main/resources/png/le-checkout-social-banner-big.png)

<p align="center">
    <picture>
        <source media="(prefers-color-scheme: dark)" srcset="./resources/png/le-checkout-dark.png">
        <source media="(prefers-color-scheme: light)" srcset="./resources/png/le-checkout-light.png">
        <img alt="Shows the banner of Le Checkout, with its logo" src="./resources/png/le-checkout-dark.png" width="300">
    </picture>
</p>

<div align="center">

[![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-%23FE5196?logo=conventionalcommits&logoColor=white)](https://conventionalcommits.org)
<!-- ALL-CONTRIBUTORS-BADGE:START - Do not remove or modify this section -->
[![All Contributors](https://img.shields.io/badge/all_contributors-4-orange.svg?style=flat-square)](#contributors-)
<!-- ALL-CONTRIBUTORS-BADGE:END -->

</div>

# LeCheckout for Jira

_Gitbranch Generator Browser Extension_

**Working Draft / PoC**

## 📚 Summary

This is a Chrome and Firefox browser extension that generates a git branch name based on the current jira issue key and the issue
summary.

:package: If you use GitHub, have a look at the alpha Test-Version of [GitHub Version](https://github.com/jolution/le-checkout-github).

## 🌟 Screenshots

![App Screenshot 1](resources/png/screenshot.png)

![App Screenshot 2](resources/png/screenshot2.png)

## 📦 Installation

### 🛒 Chrome and Firefox Store

You can install the extension from the [Chrome Web Store](https://chromewebstore.google.com/detail/dlnckhalkgolbmdjengopemhjihfcgde) or [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/lecheckout-jira).

We recommend using the store versions for the best experience, as they are automatically updated and maintained.

**✨⭐️ Like the extension? Give it a ⭐️⭐️⭐️⭐️⭐️ review — we’d love your support! ✨**

<p>
  <a href="https://chromewebstore.google.com/detail/dlnckhalkgolbmdjengopemhjihfcgde">
    <picture>
      <source srcset="https://i.imgur.com/XBIE9pk.png" media="(prefers-color-scheme: dark)" />
      <img height="58" src="https://i.imgur.com/oGxig2F.png" alt="Chrome Web Store" />
    </picture>
  </a>
  <a href="https://addons.mozilla.org/addon/lecheckout-jira">
    <picture>
      <source srcset="https://i.imgur.com/ZluoP7T.png" media="(prefers-color-scheme: dark)" />
      <img height="58" src="https://i.imgur.com/4PobQqE.png" alt="Firefox Add-ons" />
    </picture>
  </a>
</p>

### 📦 Installation from Source for Development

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

## Updating

Store versions (Chrome Web Store, Firefox Add-ons) are updated automatically.

### Publishing a store update (maintainers)

1. Check the latest uploaded version in **both** dashboards. The version in
   [manifest.json](./manifest.json) must be higher than both. If a bump is
   needed, run `npm version patch --no-git-tag-version` (or choose the
   appropriate version). The npm version hook keeps the manifest in sync.
2. From a clean checkout without an old `dist/` directory, run:

   ```bash
   npm ci
   npm test
   npm run test:e2e
   npm run firefox:lint
   ```

   `firefox:lint` also runs `npm run zip`, which writes the upload ZIP to
   `release/`. Select the ZIP for the version you just built and check that
   `manifest.json` is at the archive root.
3. **Chrome:** Sign in to the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
   with access to the existing LeCheckout Jira listing. Open **Package**, upload
   the ZIP, check the listing and privacy disclosures, then submit for review.
   If you choose deferred publishing, publish manually after approval.
4. **Firefox:** Sign in to the [Firefox Add-on Developer Hub](https://addons.mozilla.org/developers/)
   and choose **Upload New Version** on the existing listing. Upload the ZIP,
   add release notes, and provide source or build instructions if requested.
   Keep the existing Gecko ID. The manifest declares `required: ["none"]`
   for Mozilla's [data collection declaration](https://extensionworkshop.com/documentation/develop/firefox-builtin-data-consent/).
   Jira ticket details are processed in the browser, and only extension
   preferences are saved through browser sync storage. Revisit the declaration
   if the extension starts transmitting user data to an external service.
5. After approval, verify the version on both public listings and test the
   installed update on a Jira issue.

`npm run release` runs semantic-release; it does not replace the two dashboard
submissions above.

### Chrome (unpacked development build)

1. Pull the latest changes and rebuild: `git pull && npm run build`.
2. Open the Extension Management page by navigating to `chrome://extensions`.
3. Click the **Update** button.

## ✨Features

Why Use this Extension?

- Direct integration of the Jira ID
- Avoid typos in ID
- Avoid omitting the prefix
- Quick setup using copy and paste

### ⚙️ Options

The 🌐 selector defaults to **AUTO**: it uses the first supported browser language (DE, EN or FR), falling back to DE. Choose a specific language or switch back to **AUTO**, then select **Save** to apply the choice to the options page and the LeCheckout panel in open Jira tabs. Jira’s own interface is unaffected.

Translations for the options page, validation messages and Jira panel live in [components/locales](./components/locales). Keep the same keys in all three JSON files; change their values to edit the wording.

Configurable via the extension popup / options page:

- **Base branch:** choose the default base branch (or enter a custom one)
- **Custom branch name:** enter your own name instead of the ticket title, optionally prefilled with the title
- **Git command format:**
  - update base branch first (`git checkout <base> && git pull origin <base> && git checkout -b <branch>`)
  - checkout only (`git checkout -b <branch>`)
  - branch name only
- **Terminal:** POSIX-style `&&` (Bash, Git Bash, zsh, cmd, PowerShell 7+) or Windows PowerShell 5.1
- **Display:** show only the branch name instead of the full command, hide emojis in the prefix selector, hide the preview field

## ❓FAQ

<details>
<summary>Why do we "need" this Extension?</summary>
<p>In Jira, you can set up Development integration such as GitHub, if configured correctly by someone with permissions. This integration allows us to create branches directly. However, the native setup lacks the ability to easily select a prefix like `/feature/` or `/fix/`. Our extension is designed for users who do not have this feature enabled natively or who prefer to use specific prefixes.</p>
<p>Additionally, our extension aims to automatically prefill the prefix based on the type of Jira ticket in the future, distinguishing between bugs and features, for added convenience.</p>
</details>

<details>
<summary>Why do you include the Jira ID in the branch title?</summary>
<p>This allows us to make assignments more easily and, among other things, work with jira-prepare-commit-msg in projects.</p>
</details>

For more questions and answers, please visit
our [Q&A Discussions](https://github.com/jolution/le-checkout-jira/discussions/categories/q-a).

## ❤️ Support

If you find this project helpful, please consider giving it a star
on [GitHub](https://github.com/jolution/le-checkout-jira).

[![Star this repository](https://img.shields.io/github/stars/jolution/le-checkout-jira?style=social)](https://github.com/jolution/le-checkout-jira)

And of course, if you like the extension, please consider giving it a ⭐️⭐️⭐️⭐️⭐️ review on the [Chrome Web Store](https://chromewebstore.google.com/detail/lecheckout-jira/dlnckhalkgolbmdjengopemhjihfcgde/reviews) or [Firefox Add-ons page](https://addons.mozilla.org/addon/lecheckout-jira).

**The extension must be installed before you can leave a review.**

---

We do not currently offer direct support for this project, please use the [Discussions](https://github.com/jolution/le-checkout-jira/discussions)
or [Issues](https://github.com/jolution/le-checkout-jira/issues) section for any questions or issues you may have.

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
- [ ] Optional Jira On-Premise domains (pending value check and technical spike, see [ADR 0001](docs/decisions/0001-optional-jira-on-premise-domains.md))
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

## ✍️ Authors (in alphabetical order)

- [@juliankasimir](https://www.github.com/juliankasimir)
- [@pimmok](https://www.github.com/pimmok)

## 💎 Sponsor (in alphabetical order)

### Atos

We are grateful for the support from [Atos](https://atos.net), which enables us to continue our open source work.

<img style="max-width: 100px;" width="100" src="https://raw.githubusercontent.com/DE-AMS-AD-VAPPS/brand/refs/heads/main/assets/atos_logo--blue.svg" alt="Atos logo">

### JetBrains

Many thanks to [JetBrains](https://jetbrains.com), which provided us two times with a yearly license for all their programs for
the open source work on this project.

<img style="max-width: 50px" width="50" src="https://resources.jetbrains.com/storage/products/company/brand/logos/WebStorm_icon.png" alt="WebStorm logo">

## ⚖️ License

See the [LICENSE](LICENSE) file for details.

## ℹ️ Disclaimer

**LeCheckout** is an independent open-source project and is not affiliated with, endorsed by, or associated with Atlassian®, Jira®, or any of their subsidiaries or products.  
All references to Jira® are for descriptive and interoperability purposes only.

The visual style and logo of LeCheckout are inspired by the *Monkey Island* franchise. This project is not affiliated with, endorsed by, or associated with *Monkey Island*, Lucasfilm™, LucasArts™, Disney®, or any related entities. All trademarks and copyrights are the property of their respective owners.

## ✨ Contributors

Thanks goes to these wonderful people ([emoji key](https://allcontributors.org/docs/en/emoji-key)):

<!-- ALL-CONTRIBUTORS-LIST:START - Do not remove or modify this section -->
<!-- prettier-ignore-start -->
<!-- markdownlint-disable -->
<table>
  <tbody>
    <tr>
      <td align="center" valign="top" width="14.28%"><a href="https://jochensimon.com/"><img src="https://avatars.githubusercontent.com/u/17846993?v=4?s=100" width="100px;" alt="Jochen Simon"/><br /><sub><b>Jochen Simon</b></sub></a><br /><a href="#design-pimmok" title="Design">🎨</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/juliankasimir"><img src="https://avatars.githubusercontent.com/u/120172350?v=4?s=100" width="100px;" alt="Julian Kasimir"/><br /><sub><b>Julian Kasimir</b></sub></a><br /><a href="#ideas-juliankasimir" title="Ideas, Planning, & Feedback">🤔</a> <a href="https://github.com/jolution/le-checkout-jira/commits?author=juliankasimir" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="http://dikka.dev"><img src="https://avatars.githubusercontent.com/u/64754924?v=4?s=100" width="100px;" alt="Raik Rohde"/><br /><sub><b>Raik Rohde</b></sub></a><br /><a href="#ideas-Sett17" title="Ideas, Planning, & Feedback">🤔</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/raj19joshi"><img src="https://avatars.githubusercontent.com/u/112689625?v=4?s=100" width="100px;" alt="raj19joshi"/><br /><sub><b>raj19joshi</b></sub></a><br /><a href="https://github.com/jolution/le-checkout-jira/commits?author=raj19joshi" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/tobi-he"><img src="https://avatars.githubusercontent.com/u/129895563?v=4?s=100" width="100px;" alt="tobi-he"/><br /><sub><b>tobi-he</b></sub></a><br /><a href="#maintenance-tobi-he" title="Maintenance">🚧</a></td>
    </tr>
  </tbody>
</table>

<!-- markdownlint-restore -->
<!-- prettier-ignore-end -->

<!-- ALL-CONTRIBUTORS-LIST:END -->

This project follows the [all-contributors](https://github.com/all-contributors/all-contributors) specification.
Contributions of any kind welcome!
