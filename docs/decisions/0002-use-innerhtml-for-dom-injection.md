# Build Panel DOM Programmatically to Pass Firefox Validator

- **Status:** Accepted
- **Date:** 2026-12-15

## Context

Firefox's add-on submission validator flags `insertAdjacentHTML` and `innerHTML` as unsafe, even when the HTML string comes from a trusted, in-code template. This validation error blocks submission to the Firefox Add-on Store.

The panel template in [components/content/content.js](../../components/content/content.js) is generated entirely within the extension code — it contains no user-controlled, external, or untrusted content. It includes SVG icons, form inputs, and buttons, all with predefined structure.

## Decision drivers

- Fix Firefox add-on store submission validation error.
- Use only DOM methods that validators recognize as safe (createElement, appendChild, setAttribute).
- Maintain equivalent functionality and performance.
- Keep icons as SVG (not data URIs or fallback images).

## Considered options

### Keep insertAdjacentHTML (current)

- Benefits: No code change needed.
- Drawbacks: Fails Firefox add-on store validator; blocks submission.

### Use innerHTML

- Benefits: Same simplicity as insertAdjacentHTML.
- Drawbacks: Firefox validator flags `innerHTML` assignments as unsafe; still fails validation.

### Build DOM programmatically with createElement and appendChild

- Benefits: Firefox validator accepts this; uses only safe DOM methods; equivalent security profile; icons remain as SVG.
- Drawbacks: Significantly more verbose (>100 lines vs <1 line); harder to read and maintain.

### Use a template element with cloneNode

- Benefits: Semantic HTML pattern for templating.
- Drawbacks: Requires HTML template in manifest or dynamic creation; still needs to handle SVG content; no validator advantage.

## Decision

Refactor `panelTemplate()` from a string-generating function to one that constructs and returns a DOM element using `createElement`, `appendChild`, `setAttribute`, and `createElementNS` (for SVG).

Create a helper function `createIcon()` that builds SVG elements programmatically using `createElementNS` and `DOMParser` to safely parse SVG path strings.

## Consequences

- Firefox add-on store submission validation will pass.
- No functional changes to the extension's behavior or appearance.
- Icon SVGs are now constructed safely using `createElementNS` and `DOMParser` instead of injected as HTML.
- E2E tests in both Chrome and Firefox should still pass, confirming the panel renders and behaves identically.
- Code is more verbose but complies with strict CSP and validator requirements.

## Validation

After applying the fix:

1. Run the existing unit tests to confirm the DOM construction works: `npm test`.
2. Run the E2E tests to confirm the panel still renders correctly in both Firefox and Chrome: `npm run test:e2e`.
3. Build the extension and resubmit to the Firefox store: verify the validator no longer flags unsafe DOM operations.
4. Confirm the branch name panel displays correctly on both Jira Cloud and On-Premise test instances.
5. Test that icons render correctly, custom name input works, and copy button functions as expected.

## References

- [Mozilla WebExtensions Security Documentation](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/Content_Security_Policy)
- [Firefox Add-on Store Validation](https://extensionworkshop.com/documentation/publish/add-on-policies/)
- Related issue: Firefox add-on submission checklist validation error
