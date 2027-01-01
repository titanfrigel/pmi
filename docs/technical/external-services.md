# External services

Every service outside the repository that the platform or its delivery depends on: what it is used for, which account owns it, its plan and limits, and where it is configured. Credentials are never written here; the [repository secrets and variables](index.md#repository-secrets-and-variables) list where each one is stored.

All services run on free plans (ADR [0006](../adr/0006-hosting.md)). Limits were taken from the vendors' pages on the date of the linked decision record; check them again before relying on them.

## Overview

| Service | Used for | Status | Account | Decision |
|---|---|---|---|---|
| [GitHub](#github) | Code, pull requests, CI/CD, project board, security scanning, documentation hosting | In use | `titanfrigel` (repository owner) | [0015](../adr/0015-repository-tooling.md), [0013](../adr/0013-documentation-site.md) |
| [Render](#render) | Hosts the API and the web app | In use | Render workspace of the repository owner | [0006](../adr/0006-hosting.md) |
| [Neon](#neon) | Production PostgreSQL database | In use | Neon organization `titanfrigel` | [0006](../adr/0006-hosting.md), [0004](../adr/0004-database-and-orm.md) |
| [Renovate](#renovate) | Dependency update pull requests | In use | GitHub app installed on the repository | [0015](../adr/0015-repository-tooling.md) |
| [OpenSSF Scorecard](#openssf-scorecard) | Weekly supply-chain security score | In use | None (public API) | [0015](../adr/0015-repository-tooling.md) |
| [Package registries](#package-registries) | npm packages, Docker images, Android build dependencies | In use | None (anonymous) | [0003](../adr/0003-package-manager-and-monorepo.md) |
| [Wikimedia Commons](#wikimedia-commons) | Photos on the destination pages | In use | None (no key) | [Dataset](https://github.com/titanfrigel/pmi/blob/dev/data/README.md#photos) |
| [Expo push service](#expo-push-service) | Result notifications on Android | Planned (M5) | To be created | [0009](../adr/0009-result-notifications.md) |
| [OpenFreeMap](#openfreemap) | Map tiles on web and mobile | In use on web, planned on mobile | None (no key) | [0010](../adr/0010-maps-and-tiles.md) |

## GitHub

- **Repository**: [titanfrigel/pmi](https://github.com/titanfrigel/pmi), public. The three team members are collaborators and code owners (`.github/CODEOWNERS`).
- **Actions**: the workflows in `.github/workflows` (CI, Android build, gitleaks, dependency check, pull request title, CodeQL default setup, Scorecard, release-please, deploy, docs, links). Free for public repositories.
- **Rulesets**: `main` (merge commits from release pull requests) and `dev` (squash merges), both requiring the CI checks (see the CI/CD section of the [technical documentation](index.md)).
- **Security**: secret scanning with push protection, CodeQL default setup, private vulnerability reporting ([security policy](https://github.com/titanfrigel/pmi/blob/main/SECURITY.md)).
- **Pages**: this documentation site, published by the `docs` workflow from `main` at <https://titanfrigel.github.io/pmi/>.
- **Projects**: the public [project board](https://github.com/users/titanfrigel/projects/3), with milestones M1 to M6 and one issue per milestone.
- **Environment** `production`: deployments from `main` only; holds `RENDER_DEPLOY_HOOK_URL`.

## Render

- **Service**: web service `pmi`, region Frankfurt, free plan, at <https://pmi-05s6.onrender.com>.
- **Deploys**: auto-deploy is off; the `deploy` workflow calls the deploy hook after CI passes on `main`. Build and start commands, environment and health check are in [Deployment](index.md#deployment).
- **Limits**: 512 MB of memory and 0.1 CPU, 750 instance hours per month. The service spins down after 15 minutes without traffic and takes about a minute to start: open the site a few minutes before a demo.
- **Access**: only the workspace owner can change the service; invite the other team members to the workspace so the service does not depend on one person.

## Neon

- **Project**: `pmi`, region AWS Europe Central 1 (Frankfurt), PostgreSQL 18, organization `titanfrigel`, free plan.
- **Database**: database and role `pmi` on the default branch `main`; the pooled connection string is the `DATABASE_URL` of the Render service. The API applies migrations at start-up.
- **Limits**: 1 GB of storage per branch and 100 compute-unit hours per project, with a 0.25 CU compute that scales to zero when idle; the first query after a pause waits for the compute to start. Point-in-time restore covers the last 6 hours.
- **Access**: invite the other team members to the Neon organization so the database does not depend on one person.

## Renovate

- The Renovate GitHub app opens dependency update pull requests into `dev` as configured in `renovate.json`: grouped updates, a 3-day minimum release age matching pnpm's, and Expo SDK packages left to `pnpm exec expo install`.
- Its Dependency Dashboard issue lists pending and rate-limited updates.

## OpenSSF Scorecard

- The `scorecard` workflow runs weekly and on `main`, publishes the results to the public Scorecard API (`publish_results: true`) and uploads them to the repository's code scanning alerts.

## Package registries

- **npm registry**: every JavaScript dependency, installed by pnpm with a 3-day minimum release age and signature checks in CI (`pnpm audit signatures`).
- **Docker Hub**: the `postgres:18` image for local development (`compose.yaml`) and the CI database service.
- **Google Maven and Maven Central**: Android build dependencies, downloaded by Gradle in the `build-android` job.

## Wikimedia Commons

- The browser loads the photos of a destination page straight from Wikimedia, from the addresses in the dataset.
- **Limits**: Wikimedia refuses a thumbnail width outside its [standard sizes](https://www.mediawiki.org/wiki/Common_thumbnail_sizes). The dataset has 1,920 px files and smaller originals; the web app asks for 960 px instead of 1,920 px.
- If a photo does not load, its alternative text and its credits stay on the page.

## Expo push service

- Planned with the mobile notifications (M5): the API will send one notification per student through Expo's push service when results are published. An Expo account and its credentials are created then, and this page updated with them.

## OpenFreeMap

- The web map loads its style and vector tiles from the public OpenFreeMap instance, with no key and no request limit; the mobile map will too. Offline tile downloads must stay under 3,000 tiles and 50 MB and send a unique User-Agent. There is no SLA; the list view keeps the catalogue usable if tiles fail.
