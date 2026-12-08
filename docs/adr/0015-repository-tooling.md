---
status: accepted
date: 2026-12-08
packages: [pnpm, "@biomejs/biome", vitest, "@vitest/coverage-v8", "@testing-library/react", "@testing-library/user-event", "@testing-library/jest-dom", jsdom, axe-core, jest, jest-expo, "@testing-library/react-native", "@types/jest", knip, dependency-cruiser, lefthook, markdownlint-cli2, "@fastify/static", tsx, "@types/node", "@types/react", "@types/react-dom", "@playwright/test", "@axe-core/playwright"]
---

# Repository tooling

## Context and problem

The monorepo (ADR 0003) needs one toolchain that three people run the same way locally and in CI: formatting, linting, strict types, tests with accessibility checks (NFR-3), unused-code detection, the layer rules of ADR 0014, secret scanning, dependency hygiene, releases and an installable Android build. `pnpm check` must run all of it.

## Decision drivers

- One command (`pnpm check`) locally and in CI, identical on Windows and Linux.
- Few tools, each well maintained (checked on the npm registry on 2026-12-07).
- Supply-chain protection at install time on a public repository.
- Accessibility evidence for the defence: automated axe checks at unit and end-to-end level.
- Free on a public GitHub repository.

## Considered options

| Concern | Chosen | Rejected alternative |
|---|---|---|
| Node version | Node 26 LTS in `.node-version` and `devEngines` | Node 24 LTS: older; Node 26 is the current LTS |
| Install policy | pnpm settings: `minimumReleaseAge` 3 days, `trustPolicy: no-downgrade`, `strictDepBuilds`, `blockExoticSubdeps`, `allowBuilds` list; frozen lockfile in CI | Renovate delay only: not enforced at install time |
| Format and lint | Biome (2.6.10) | Prettier + ESLint: two tools, more configuration |
| Tests (domain, API, web) | Vitest (5.1.2) + coverage-v8, coverage reported not enforced; web adds Testing Library, jest-dom, jsdom | `node:test`: no Vite integration |
| Accessibility in unit tests | `axe-core` (4.14.1) with a small test helper | `vitest-axe` 0.1.0: unpublished since January 2025 |
| Mobile tests | Jest 30 + `jest-expo` 58 + React Native Testing Library 14 | Vitest: not Expo's documented runner |
| End-to-end (T2) | Playwright (1.65.2) + `@axe-core/playwright` on key journeys | None: loses keyboard and axe evidence on real pages |
| Unused code | Knip (6.53.0) | depcheck: no monorepo awareness |
| Layer rules (ADR 0014) | dependency-cruiser (18.9.0) | Biome `noRestrictedImports`: no cycle detection or layer expressions |
| Git hooks | lefthook (2.3.2) running Biome and gitleaks on staged files | husky: shell scripts, no parallelism |
| Secret scanning | gitleaks v8.30.1 binary in CI and hooks, plus GitHub secret scanning | Betterleaks: younger project |
| Markdown | markdownlint-cli2 (0.24.2) + lychee GitHub Action v2 | None |
| Dependency audit | `pnpm audit --audit-level high --prod` and `pnpm audit signatures` | osv-scanner: extra binary |
| Dependency updates | Renovate targeting `dev` | Dependabot: weaker grouping and lockfile maintenance |
| Code scanning | CodeQL default setup, OpenSSF Scorecard action | CodeQL workflow file: more to maintain |
| Releases | release-please action v4, SemVer, generated `CHANGELOG.md` | Changesets: duplicates Conventional Commit PR titles |
| API runtime support | `@fastify/static` (serves the web build), `tsx` (dev runner); type packages `@types/node`, `@types/react`, `@types/react-dom` | — |
| Local database | Docker Compose with the official `postgres:18` image | `postgres:19`: just released, ahead of managed hosts |
| Android build in CI | `expo prebuild` (Continuous Native Generation, `android/` ignored) + Gradle `assembleRelease`, signed with a CI keystore held in GitHub secrets | Debug APK: not representative of release |
| Repository files | MIT licence, Contributor Covenant 2.1, CODEOWNERS, shared VS Code settings and extensions | Dev container: Docker and Android emulators conflict on Windows |
| Not adopted | Observability stack (A3), runbooks (C3), licence allowlist (D5) | Out of proportion for the project |

## Decision outcome

Chosen: the tools above. `pnpm check` runs Biome, the type check, Knip, dependency-cruiser, markdownlint and all unit tests; CI runs the same command, then end-to-end tests and the Android build. The team is `titanfrigel`, `antoninmiranda` and `michelguillaume`, all with write access; every PR needs one approving review from another member.

## Consequences

- release-please opens release PRs with a personal access token stored as a secret, otherwise CI does not run on them.
- `allowBuilds` must list every package whose install script is approved (esbuild, lefthook and any added later); a new install script fails the install until reviewed.
- The Android keystore is a secret held by the repository owner; losing it means re-signing under a new key, which matters only for updates over an installed build.
- gitleaks is feature complete and receives security fixes only; replace it if fixes stop.
- Expo SDK support for Node 26 is checked when the mobile app is created; fall back to Node 24 through a new ADR if it fails.

## Links

- [Node.js releases](https://nodejs.org/en/about/previous-releases)
- [pnpm settings](https://pnpm.io/settings)
- [Expo monorepos](https://docs.expo.dev/guides/monorepos/)
- [Expo unit testing](https://docs.expo.dev/develop/unit-testing/)
- [Expo local production builds](https://docs.expo.dev/guides/local-app-production/)
- [lefthook](https://lefthook.dev/installation/node/)
- [gitleaks](https://github.com/gitleaks/gitleaks)
- [release-please action](https://github.com/googleapis/release-please-action)
- [lychee action](https://github.com/lycheeverse/lychee-action)
- [ADR 0003: Package manager and monorepo](0003-package-manager-and-monorepo.md)
- [ADR 0014: Architecture style](0014-architecture-style.md)
