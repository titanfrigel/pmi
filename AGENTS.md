# International Mobility Platform

Web platform and native Android app for a fictional engineering school that assigns its 4th-year students to real partner universities. This file is the single source of project memory for coding agents.

## Project setup

<!-- senior-standards:setup v1 -->
- Goal: A fictional engineering school's international mobility platform (web + native mobile, shared API) that assigns 1,000 generated students to 100 real universities using a configurable, versioned rules engine and at least two algorithms (including Gale-Shapley), meeting WCAG 2.2 AA; Epitech PGE5 project, defence end of January 2027.
- Docs: full
- Tests: standard
- Public repository: yes
- Maintained over time: yes
- Versioned releases: yes
- Overrides: none
- Recorded: 2026-12-07

## Stack

- Language: TypeScript everywhere, pnpm workspaces monorepo ([ADR 0002](docs/adr/0002-core-stack.md), [ADR 0003](docs/adr/0003-package-manager-and-monorepo.md)).
- API: Node.js + Fastify, Zod schemas generating OpenAPI; typed client via openapi-typescript and openapi-fetch ([ADR 0002](docs/adr/0002-core-stack.md), [ADR 0007](docs/adr/0007-api-contract-and-client.md)).
- Web: Vite + React SPA with React Router and TanStack Query, served by the API ([ADR 0002](docs/adr/0002-core-stack.md), [ADR 0008](docs/adr/0008-data-fetching-and-offline-catalogue.md)).
- Mobile: Expo / React Native, Android only, development build; offline catalogue via TanStack Query persisted to expo-sqlite; push via expo-notifications ([ADR 0008](docs/adr/0008-data-fetching-and-offline-catalogue.md), [ADR 0009](docs/adr/0009-result-notifications.md)).
- Data: PostgreSQL with Drizzle ORM and drizzle-kit migrations ([ADR 0004](docs/adr/0004-database-and-orm.md)).
- Auth: Better Auth, roles student and admin; authorisation in the application layer ([ADR 0005](docs/adr/0005-authentication.md)).
- Maps: MapLibre (web and mobile) with OpenFreeMap tiles ([ADR 0010](docs/adr/0010-maps-and-tiles.md)).
- Domain: own rules-engine configuration format; Gale-Shapley and Boston algorithms ([ADR 0011](docs/adr/0011-rules-engine-representation.md), [ADR 0012](docs/adr/0012-assignment-algorithms.md)).
- Hosting: Render web service (API + web) and Neon PostgreSQL; docs on GitHub Pages with VitePress ([ADR 0006](docs/adr/0006-hosting.md), [ADR 0013](docs/adr/0013-documentation-site.md)).
- Architecture: hexagonal ([ADR 0014](docs/adr/0014-architecture-style.md)).

## Commands

- `pnpm check`: Biome, markdownlint, type check, Knip, layer rules (dependency-cruiser), OpenAPI and design token drift, and all tests; CI runs the same.
- `pnpm dev`: PostgreSQL in Docker Compose, the API and the web app in watch mode.
- `pnpm test`: all tests; set `DATABASE_URL` to include the PostgreSQL integration tests.
- `pnpm openapi`: regenerate `apps/api/openapi.json` and the client after changing an API route.
- `pnpm tokens`: regenerate `packages/design-tokens/theme.css` after changing `src/tokens.ts`.
- `pnpm --filter @pmi/mobile android`: build and run the Android development build.
- Mobile packages: install with `pnpm exec expo install <package>` in `apps/mobile` so versions match the Expo SDK.

## Layout

See the architecture overview for the layers:

- `apps/api`: Fastify API; `application` (use cases, ports), `contracts` (document schemas) and `adapters` (HTTP, persistence, auth, push, import).
- `apps/web`: Vite + React SPA, feature folders.
- `apps/mobile`: Expo Android app, feature folders.
- `packages/domain`: pure domain (rules engine, algorithms, stability checker, generator); no I/O dependencies.
- `packages/api-client`: typed client; `src/schema.d.ts` is generated from `apps/api/openapi.json`, do not edit it.
- `packages/design-tokens`: colours, type scale, spacing and radii in `src/tokens.ts`; `theme.css` is generated from it, do not edit it.
- `data/`: curated university records with sources and photo licences.
- `docs/`: requirements, architecture, ADRs, user and technical docs (VitePress).
- `docs/subject/`: the project subject, ignored by git; do not commit.

## Conventions

- Conventional Commits.
- When work on an issue's task starts, set the issue to "In progress" on the GitHub Projects board (project 3, owner `titanfrigel`) if it is not already.
- When the pull request is merged into `dev`, set the issue to "Done" on the board and leave it open; issues close when the release reaches `main`, through a `Closes #<issue>` footer in the commit message (not only in the pull request description).
- Feature branches `<type>/<short-topic>` from `dev`; PRs into `dev`; release PRs `dev` → `main`.
- Layer rules in `docs/architecture/overview.md` are enforced in CI; do not bypass them.
- Update docs in the same change as the code. ADRs are append-only.
- Add a dependency, service, database or hosting provider only through the decision gate and an accepted ADR.
- Relative imports in TypeScript workspaces use `.ts`/`.tsx` extensions (Node runs workspace packages from source); the Expo app uses extensionless imports.
- Validate only at I/O boundaries with Zod; the domain throws typed errors; the API maps them to RFC 9457 problem details with field errors.
- Students reach their own data only through `/me/...` routes; routes with a student id are admin-only.
- Rule configurations and published runs are immutable; changes create new versions.
- Every real data point carries its source; every photo its author and licence; no logos, no reference to any existing school.
- UI meets WCAG 2.2 AA; the map always has an equivalent list view.
- Web UI uses the shadcn/ui components in `apps/web/src/components/ui`; add and adapt one as described in `docs/technical/web-design-system.md`.

## Documentation

- [Requirements](docs/product/requirements.md)
- [Architecture overview](docs/architecture/overview.md)
- [Decision records](docs/adr/README.md)
- [Contributing](CONTRIBUTING.md)

## MCP servers

None.
