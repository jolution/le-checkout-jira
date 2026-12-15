# Monorepo vs. Multiple Repositories for Le-Checkout Platform

- **Status:** Proposed
- **Date:** 2026-12-15

## Context

Le-Checkout currently supports Jira with a separate GitHub extension planned. Azure Boards support is under consideration. With 3+ platform integrations, the shared core logic (branch name generation, slug formatting, internationalization, settings management) is duplicated across repositories.

Each platform requires a dedicated DOM adapter and API integration, but the fundamental logic is identical. This duplication increases maintenance burden: bug fixes must be applied separately, language packs must be maintained in multiple places, and version coordination becomes complex.

The existing GitHub extension (le-checkout-github) is already a separate repository, demonstrating that the team has established the pattern of multiple repos.

## Decision drivers

- Code duplication in core logic (branch-name.js, settings, i18n, tests)
- Bug fixes and improvements must be applied to multiple repositories independently
- Language packs and feature updates need coordination across 3+ repos
- Build, testing, and release infrastructure can be standardized
- Teams may work across multiple extensions
- Maintainability and velocity as the platform grows

## Considered options

### Option A: Separate Repositories (Status quo)

Each extension lives in its own repository with full independence.

- Benefits:
  - Fully independent releases and versioning
  - Simple to understand; no "monorepo magic"
  - Each team can work without affecting others
  - Lower barrier to external contributors (fork and PR one repo)

- Drawbacks:
  - 100% code duplication: branch-name.js, settings.js, i18n, test utilities
  - Bug fixes must be cherry-picked to 3+ repos (risk of divergence)
  - Language packs must be maintained in parallel
  - Atomic commits across related changes are impossible
  - Shared infrastructure (build, lint, test config) cannot be easily updated
  - No single source of truth for core logic

### Option B: Monorepo + Core Package

Single monorepo with separate workspace packages: `le-checkout-core`, `le-checkout-jira`, `le-checkout-github`, `le-checkout-azure`.

- Benefits:
  - Single source of truth for core logic (branch-name.js, settings, i18n)
  - Atomic commits across all extensions
  - Shared testing, linting, and build infrastructure
  - Language packs maintained once
  - Bug fixes applied once, benefit all extensions immediately
  - Easier to onboard new team members (one repo)
  - Can enforce consistent version/release cycles

- Drawbacks:
  - More complex build pipeline (workspace dependencies, publishing strategy)
  - Larger repository (requires more careful .gitignore and cloning time)
  - Requires governance discipline (prevent circular dependencies, enforce module boundaries)
  - Harder to maintain independent release cycles if needed
  - Steeper learning curve for contributors unfamiliar with monorepo tooling

### Option C: Hybrid Approach

Publish core logic as an NPM package; keep platform extensions in separate repositories. Gradually migrate existing repos to consume the core package.

- Benefits:
  - Eliminates code duplication without full monorepo commitment
  - Each extension can still release independently
  - Lower complexity than monorepo
  - Extensions already in separate repos (GitHub, Jira, Azure) continue as-is
  - Easier migration path (can adopt incrementally)
  - Minimal initial risk

- Drawbacks:
  - Initial overhead: extracting and publishing the core package
  - Requires NPM/package registry setup (GitHub Packages or npm.org)
  - Core and extensions have separate version lifecycles (requires coordination)
  - Testing across core + extension variants is more complex
  - Not a true monorepo (some benefits are still missing)

## Decision

**Decision is PENDING.** This ADR documents the options and decision criteria for discussion with project stakeholders.

No implementation will proceed until the following questions are answered:

1. What is the expected release cadence per extension? (Independent or synchronized?)
2. How often do platform adapters (Jira DOM, GitHub API, Azure API) change relative to core logic?
3. What is the team's comfort level with monorepo tooling and discipline?
4. Is publishing a public NPM package acceptable for Option C?
5. Are there organizational or policy preferences that influence this choice?

## Validation

Before acceptance, perform the following:

1. **Code audit**: Measure actual duplication in le-checkout-jira and le-checkout-github.
   - What % of code is shared? (Expected: branch-name.js, settings.js, i18n, tests)
   - What % is platform-specific? (Expected: DOM adapters, API integrations)

2. **Impact analysis**: Document specific pain points from current duplication.
   - Recent bugs or language pack updates that required multiple PRs
   - Time spent synchronizing changes across repos

3. **GitHub extension assessment**: Examine le-checkout-github for compatibility with proposed core package.
   - Can branch-name.js be extracted without changes?
   - What are the structural differences in settings and i18n?

4. **Team input**: Clarify organizational preferences.
   - Release strategy for extensions
   - Existing monorepo patterns in related projects (if any)
   - Team capacity for managing NPM packages or monorepo infrastructure

5. **Technical spike (Option B or C)**: Create a proof-of-concept.
   - Extract core into a workspace or NPM package
   - Migrate one extension to consume the core
   - Measure build time, CI complexity, and developer friction

## Next steps

1. Present options to project stakeholders
2. Gather answers to decision criteria (Q1–Q5 above)
3. Run code audit to quantify duplication
4. Update ADR status to "Accepted" with rationale

## Consequences

**If Option A is chosen:** Duplication accepted; establish clear guidelines for syncing code changes (e.g., shared issue templates, contributing guidelines).

**If Option B is chosen:** Migrate to monorepo structure; update CI/CD pipeline; invest in documentation and development setup.

**If Option C is chosen:** Create core NPM package; update le-checkout-jira and le-checkout-github to consume it; publish to GitHub Packages or npm registry.

## References

- le-checkout-jira repository
- le-checkout-github repository
- [ADR 0001: Optional Jira On-Premise Domains](0001-optional-jira-on-premise-domains.md)
- [Branch name generation logic](../../components/branch-name.js)
