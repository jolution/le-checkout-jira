# Optional Jira On-Premise Domains

- **Status:** Proposed
- **Date:** 2026-12-10

## Context

LeCheckout for Jira supports Jira Cloud and Jira On-Premise. Cloud is detected automatically via `*.atlassian.net`. On-Premise instances use organization-specific hosts, so `manifest.json` currently requests the broad host permission `https://*/browse/*`. This injects the content script on any site with a `/browse/` path, triggers a broad permission warning on install, and invites stricter store reviews. Users should only need to grant access to the Jira instances they use.

The path-based match pattern also misses issue views that Jira reaches without a full page load. Browsers inject content scripts only on document load, so if a user starts on a page outside `/browse/*` (for example the project issue view `/projects/<KEY>/issues/<ISSUE>`, or a board or backlog) and Jira then navigates to `/browse/<ISSUE>` via `history.pushState`, the panel stays missing until the page is reloaded. Observed on Jira On-Premise in Chrome. The content script already re-mounts the panel on DOM changes, so it would handle this navigation if it were injected on the starting page. Widening the static patterns further (for example `https://*/projects/*`) would broaden the permission even more.

Atlassian's current Data Center end-of-life guidance sets March 28, 2029 as the end-of-life date. Since On-Premise can also refer to older Jira Server installations, the value of adding support should be assessed against the remaining lifecycle and demand among existing users before investing in implementation.

## Decision drivers

- Keep Jira Cloud working without extra setup.
- Limit On-Premise access to domains explicitly configured by the user.
- Preserve the user's configuration independently from the browser's permission state.
- Support both Chrome and Firefox.
- Show the panel regardless of the Jira page the user navigated from.
- Confirm that continued support is worthwhile given Jira Data Center's announced end-of-life timeline and actual user demand.

## Considered options

### Keep the status quo

- Benefits: No implementation effort; On-Premise works without setup.
- Drawbacks: Broad host permission and install warning remain for all users, including Cloud-only users.

### Drop On-Premise support

- Benefits: Minimal permissions (`*.atlassian.net` only); less code and fewer tests to maintain; aligns with Atlassian's Data Center end-of-life; allows switching the issue lookup to Jira Cloud REST API v3.
- Drawbacks: Breaks the extension for existing On-Premise users before their instances are retired.

### A Cloud/On-Premise enablement toggle

- Benefits: Simple to explain.
- Drawbacks: Does not identify which On-Premise host should receive access.

### Explicit On-Premise domain configuration

- Benefits: Enables requesting access only for configured Jira hosts.
- Drawbacks: Requires settings UI, persistent configuration, and browser-specific permission and content-script handling.

## Decision

Propose keeping Jira Cloud automatically supported and allowing users to add one or more On-Premise domains explicitly. Request access only after the user adds a domain and confirms the browser permission prompt.

Persist configured domains across browser restarts and extension updates. Treat saved configuration and granted browser access as separate state: revoking access should leave the domain configured and show that access must be granted again. Removing a domain should remove its saved configuration and associated permission where supported.

This proposal is not accepted until its product value is confirmed. If it is worthwhile, validate the browser behavior with a technical spike before implementation.

## Illustrative UI

The mockup below illustrates the proposed Jira installation settings. It is a visual aid, not a binding UI specification.

![Illustrative mockup of Jira installation settings, including Cloud and On-Premise domains and permission states](assets/jira-installations-mockup.png)

## Consequences

- The issue lookup stays on REST API v2 (`CONFIG.JIRA_API.issuePath`) because it is the only version available on both Cloud and On-Premise. Once On-Premise support ends (at the latest with the Data Center end-of-life), switch to REST API v3 and remove the On-Premise context-path handling in `fetchIssue`.

- Users can configure only the Jira On-Premise hosts they need.
- The extension needs settings UI for adding, removing, and showing permission status for domains.
- Permission requests and content-script activation may need different implementation details in Chrome and Firefox.
- Content scripts can match whole configured hosts (`https://<host>/*`) instead of `/browse/*`, so in-app navigation from other Jira pages is covered without broadening access to unrelated sites.

## Validation

Run a technical spike in Chrome and Firefox to verify:

- Exact-domain optional host permission requests.
- Content-script activation on configured hosts.
- Behavior when permission is denied or later revoked.
- Persistence of configured domains across browser restarts and extension updates.
- Panel appears after in-app navigation from the project issue view, board and backlog to `/browse/<ISSUE>`.

Before the technical spike, confirm the applicable Jira product lifecycle dates and assess demand among existing On-Premise users. Stop if the remaining value does not justify the implementation and maintenance cost.

## References

- [README roadmap](../../README.md)
- [Atlassian Data Center end-of-life guidance](https://www.atlassian.com/licensing/data-center-end-of-life)
