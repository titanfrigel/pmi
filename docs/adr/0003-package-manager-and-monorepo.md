---
status: accepted
date: 2026-12-07
packages: [pnpm]
---

# Package manager and monorepo layout

## Context and problem

ADR 0002 makes the project a TypeScript monorepo holding the API, the web app, the mobile app and shared packages (domain types, API client). The repository needs one package manager that installs every workspace, runs scripts across them and keeps a single lockfile, so that a newcomer can install and test everything with one command (NFR-8).

## Decision drivers

- One install and one test command across all workspaces.
- Strict dependency isolation: a package uses only what it declares.
- Reproducible, locked installs in CI.
- Compatibility with Expo in a monorepo.
- Package health.

## Considered options

| Option | Verdict |
|---|---|
| pnpm workspaces | Chosen: strict isolation, fast installs, one lockfile, `pnpm -r` runs scripts across workspaces |
| pnpm workspaces + Turborepo | Rejected for now: task caching brings little with about five packages; can be added later if CI slows down |
| npm workspaces | Rejected: hoisting lets undeclared (phantom) dependencies slip through |

Package health on 2026-12-07: `pnpm` 12.26.0, last published 2026-12-04, ~380M weekly downloads; `turbo` 2.11.14, last published 2026-12-06, ~52M weekly downloads.

## Decision outcome

Chosen: pnpm workspaces, because they give one lockfile, strict dependency isolation and recursive scripts without an extra build orchestrator. The pnpm version is pinned through the `packageManager` field and enabled through Corepack.

## Consequences

- Newcomers need Node.js and Corepack; the README documents the exact steps.
- Expo in a pnpm monorepo may need linker or Metro settings; to be checked against the Expo monorepo guide at install time.
- Turborepo stays an option if CI duration becomes a problem; adding it needs a new ADR.

## Links

- [pnpm workspaces](https://pnpm.io/workspaces)
- [Expo monorepo guide](https://docs.expo.dev/guides/monorepos/)
- [ADR 0002: Core stack](0002-core-stack.md)
