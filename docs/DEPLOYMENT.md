# Publishing a store update

1. Check the latest uploaded version in **both** dashboards. The version in
   [manifest.json](../manifest.json) must be higher than both. If a bump is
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
   `manifest.json` is at the archive root. Upload this same ZIP to both stores;
   no separate Firefox build is needed.
3. **Chrome:** Sign in to the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
   with access to the existing LeCheckout Jira listing. Select the listing,
   open **Package** > **Upload new package**, upload
   the ZIP, check the listing and privacy disclosures, then submit for review.
   If you choose deferred publishing, publish manually after approval.
4. **Firefox:** Open [My Add-ons in the Firefox Developer Hub](https://addons.mozilla.org/developers/addons)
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
