# International Mobility Platform

[![ci](https://github.com/titanfrigel/pmi/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/titanfrigel/pmi/actions/workflows/ci.yml) [![docs](https://github.com/titanfrigel/pmi/actions/workflows/docs.yml/badge.svg?branch=main)](https://titanfrigel.github.io/pmi/)

A web platform and an Android app for a fictional engineering school that assigns its 1,000 fourth-year students to 100 real partner universities, using configurable, versioned rules and two assignment algorithms. Built as an educational project.

> **Educational project: fictional partnerships.** The universities are real; the school, its partnerships and all students are fictional and generated.

## Purpose

The administration must assign every student a destination that respects their ordered wishes and profile, under rules it can change without a developer, and must be able to explain and replay every result. See the [requirements](docs/product/requirements.md) for detail.

## Quick start

Prerequisites:

- [pnpm](https://pnpm.io/installation) 11 or later. The repository pins its pnpm version and Node.js 26 in `package.json`; pnpm downloads both on first use, so a system Node.js is not required.
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) for the local PostgreSQL database.
- [gitleaks](https://github.com/gitleaks/gitleaks#installing), used by the pre-commit hook (`winget install gitleaks` or `brew install gitleaks`).
- For the Android app: [Android Studio](https://developer.android.com/studio) with an emulator, and JDK 17 or later (Android Studio ships one).

Install and run:

```sh
pnpm install
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
pnpm dev                    # starts PostgreSQL, the API on :3000 and the web app on :5173
```

Run the Android app on a started emulator, with `pnpm dev` running for the API:

```sh
pnpm --filter @pmi/mobile android
```

## Commands

| Command | What it does |
|---|---|
| `pnpm check` | Lint and format check, Markdown lint, type check, unused code, layer rules, OpenAPI drift and all tests. CI runs the same command. |
| `pnpm dev` | Starts PostgreSQL (Docker Compose), the API and the web app in watch mode. |
| `pnpm test` | Runs every workspace's tests. |
| `pnpm build` | Builds the web app, then the API; the API serves the web build when `WEB_DIST_DIR` is set. |
| `pnpm format` | Formats code with Biome. |
| `pnpm openapi` | Regenerates `apps/api/openapi.json` and the typed API client after an API change. |
| `pnpm layers` | Checks the architecture layer rules. |
| `pnpm docs:dev` | Serves the documentation site locally. |
| `pnpm --filter @pmi/api db:generate` | Generates a migration from the Drizzle schema. |
| `pnpm --filter @pmi/mobile android` | Builds and installs the Android development build on the emulator. |

## Documentation

- [Documentation site](https://titanfrigel.github.io/pmi/)
- [Requirements](docs/product/requirements.md)
- [Architecture overview](docs/architecture/overview.md)
- [Architecture decision records](docs/adr/README.md)
- [External services](docs/technical/external-services.md)
- [Contributing](CONTRIBUTING.md)
- [Security policy](SECURITY.md)

## Use of AI tools

AI coding assistants are used for code, tests, documentation drafts and research on university data. Every AI-produced data point is checked against and linked to a real source, and all AI-assisted code goes through the same tests and pull request review as the rest. This section lists the tools and their uses as the project progresses.
