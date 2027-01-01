# Architecture overview

<!-- Structure follows arc42-lite. -->

## 1. Context and scope

The platform assigns a fictional school's fourth-year students to real partner universities. Inside the boundary: the API, the web app (student and admin areas), the Android app (student area), the database and the documentation site. Outside: map tiles, push delivery and the hosting providers.

```mermaid
C4Context
  title System context
  Person(student, "Student", "Browses destinations, submits wishes, reads result")
  Person(admin, "Administrator", "Configures rules, runs simulations, publishes results")
  System(platform, "Mobility platform", "Web app, Android app and API")
  System_Ext(tiles, "OpenFreeMap", "Vector map tiles")
  System_Ext(expo, "Expo push service", "Delivers push notifications through FCM")
  System_Ext(docs, "Documentation site", "VitePress on GitHub Pages")
  Rel(student, platform, "Uses", "HTTPS, web and Android")
  Rel(admin, platform, "Uses", "HTTPS, web")
  Rel(platform, tiles, "Loads tiles", "HTTPS")
  Rel(platform, expo, "Sends result notifications", "HTTPS")
  Rel(student, docs, "Reads user guide")
  Rel(admin, docs, "Reads user guide")
```

- **Student**: uses the web app or the Android app; sees only their own wishes and result.
- **Administrator**: uses the web app only; manages campaigns, rule configurations, simulations and publication.
- **OpenFreeMap**: public tile server, no key; the web and mobile map clients load tiles directly (ADR 0010).
- **Expo push service**: the API sends one notification per student when results are published; Expo forwards to Firebase Cloud Messaging (ADR 0009).
- **Documentation site**: user and technical documentation built from `/docs` (ADR 0013).

## 2. Solution strategy

- **Hexagonal architecture** (ADR 0014): a pure `domain` package holds the rules engine, the algorithms, the stability checker and the generator; the API wraps it with use cases and adapters.
- **One TypeScript monorepo** with pnpm workspaces (ADR 0002, ADR 0003): a Fastify API, a Vite + React SPA, an Expo Android app and shared packages.
- **Contract first**: Zod route schemas generate the OpenAPI document; web and mobile use a typed client generated from it (ADR 0007).
- **Data as configuration**: rule configurations are versioned, immutable JSON documents; criteria are data, so adding one needs no code (ADR 0011).
- **Determinism**: every assignment run stores its configuration version, a snapshot of its input (with the cohort seed), its algorithm and the hash of its result, so it can be replayed exactly (NFR-6, [ADR 0017](../adr/0017-destination-dependent-ranking-and-run-snapshots.md)).
- **Managed free hosting**: Render runs the API and serves the SPA; Neon hosts PostgreSQL (ADR 0006).

## 3. Building blocks

```mermaid
C4Container
  title Containers
  Person(student, "Student")
  Person(admin, "Administrator")
  Container(web, "Web app", "Vite, React, React Router", "Student and admin areas")
  Container(mobile, "Android app", "Expo, React Native", "Student area, offline catalogue")
  Container(api, "API", "Node.js, Fastify", "Use cases, auth, OpenAPI, serves the web app")
  Container(domain, "Domain package", "TypeScript", "Rules engine, algorithms, stability checker, generator")
  ContainerDb(db, "Database", "PostgreSQL on Neon", "Destinations, students, wishes, configurations, runs")
  System_Ext(expo, "Expo push service")
  System_Ext(tiles, "OpenFreeMap")
  Rel(student, web, "Uses")
  Rel(student, mobile, "Uses")
  Rel(admin, web, "Uses")
  Rel(web, api, "Calls", "HTTPS, JSON")
  Rel(mobile, api, "Calls", "HTTPS, JSON")
  Rel(api, domain, "Calls in process")
  Rel(api, db, "Reads and writes", "SQL")
  Rel(api, expo, "Sends notifications", "HTTPS")
  Rel(web, tiles, "Loads tiles")
  Rel(mobile, tiles, "Loads tiles")
```

| Container | Responsibility | Technology | ADR |
|---|---|---|---|
| `apps/api` | Use cases, HTTP adapters, persistence, auth, push, seed and import, OpenAPI; serves the built web app | Fastify, Zod, Drizzle, Better Auth | 0002, 0004, 0005, 0007, 0009 |
| `apps/web` | Student area (catalogue, map, list, wishes, result) and admin area (rules, simulations, comparison, statistics, publication) | Vite, React, React Router, TanStack Query, MapLibre, Tailwind CSS, shadcn/ui | 0002, 0008, 0010, 0016 |
| `apps/mobile` | Student area on Android, offline catalogue, push registration | Expo, React Native, TanStack Query, expo-sqlite, MapLibre RN, Uniwind, React Native Reusables | 0002, 0008, 0009, 0010, 0016 |
| `packages/domain` | Entities, rules-engine evaluator with trace, Gale-Shapley and Boston, stability checker, seeded generator, metrics | TypeScript, no runtime dependencies | 0011, 0012, 0014 |
| `packages/api-client` | Types generated from the OpenAPI document and the typed client | openapi-typescript, openapi-fetch | 0007 |
| `packages/design-tokens` | Colours, type scale, spacing and radii as typed constants and a generated Tailwind theme, read by the web and Android apps | TypeScript, Tailwind CSS 4 theme, no runtime dependencies | 0016 |
| `data/` | Curated university records with sources and photo licences, loaded by the API on start-up | JSON | 0004 |
| `docs/` | User and technical documentation, ADRs | VitePress | 0013 |
| Database | Persistent state, Better Auth tables, immutable configuration versions and runs | PostgreSQL (Neon in production, Docker Compose locally) | 0004, 0006 |

## 4. Runtime view

### Wish submission (web or mobile)

```mermaid
sequenceDiagram
  actor Student
  participant Client as Web or Android app
  participant API
  participant Auth as Better Auth
  participant DB as PostgreSQL
  Student->>Client: Orders five wishes and saves
  Client->>API: PUT /me/wishes (session)
  API->>Auth: Resolve session
  Auth-->>API: Student identity and role
  API->>API: Check campaign phase is wishes open
  API->>API: Validate five distinct destinations (Zod)
  API->>DB: Replace the student's wishes in one transaction
  DB-->>API: OK
  API-->>Client: 200 with saved wishes
  Client-->>Student: Confirmation; other device sees it on next fetch
```

### Simulation and comparison (admin)

```mermaid
sequenceDiagram
  actor Admin
  participant Web as Web app
  participant API
  participant Domain
  participant DB as PostgreSQL
  Admin->>Web: Picks configuration version, algorithm, cohort
  Web->>API: POST /admin/runs
  API->>DB: Load configuration version, students, wishes, destinations
  API->>Domain: Score, rank and assign (Gale-Shapley or Boston, seeded draw)
  Domain-->>API: Assignments with reasons, metrics and blocking pairs
  API->>DB: Store the input snapshot, unless one with the same hash exists
  API->>DB: Store the run: version, input hash, engine version, result, result hash, duration
  API-->>Web: Run summary
  Admin->>Web: Opens what-if view for two runs
  Web->>API: GET /admin/runs/compare?a=&b=
  API-->>Web: Metrics side by side
```

### Publication and notification

```mermaid
sequenceDiagram
  actor Admin
  participant API
  participant DB as PostgreSQL
  participant Expo as Expo push service
  actor Student
  Admin->>API: POST /admin/campaigns/{id}/publish (run id)
  API->>DB: Mark run as official, set phase published
  API->>Expo: Send result notifications to registered push tokens
  Expo-->>Student: Push notification on Android
  Student->>API: GET /me/result
  API->>DB: Load assignment and trace
  API-->>Student: Result with reason per higher-ranked wish
```

### Failure path: a student reads another student's data

```mermaid
sequenceDiagram
  actor Attacker as Student A
  participant API
  participant Auth as Better Auth
  Attacker->>API: GET /students/{B}/wishes
  API->>Auth: Resolve session
  Auth-->>API: Student A, role student
  API->>API: Ownership check fails (A is not B)
  API-->>Attacker: 404 problem details, logged without personal data
```

Students reach their own data only through `/me/...` routes; routes taking a student id are admin-only.

## 5. Deployment view

```mermaid
flowchart LR
  Dev[Developer] -->|PR| GH[GitHub repository]
  GH --> CI[GitHub Actions: lint, types, tests, builds, layer rules]
  CI -->|merge to dev| Dev2[dev branch]
  Dev2 -->|release PR, merge to main| Main[main branch]
  Main --> CD[GitHub Actions on main]
  CD -->|deploy hook| Render[Render web service: API + web app]
  Render -->|migrations on deploy, SQL| Neon[(Neon PostgreSQL)]
  CD -->|APK artifact| Artifact[Android build artifact]
  CD -->|VitePress build| Pages[GitHub Pages docs]
```

- **Local**: Docker Compose runs PostgreSQL; one command installs, migrates and seeds demo data; the Android app runs as an Expo development build on an emulator.
- **CI** (every PR into `dev` or `main`): lint, format check, type check, tests for all workspaces, web and API builds, Android build, layer rules, OpenAPI drift check, secret scan.
- **Production** (merge to `main`, which happens through release PRs from `dev`): the deploy hook rebuilds the Render service, migrations run before the new version starts, the APK is attached as a pipeline artifact and the docs site is published.
- **Rollback**: redeploy the previous commit from Render, or revert the release PR; migrations are written to be backward compatible with the previous release.

## 6. Cross-cutting concerns

- Authentication and authorization: Better Auth handles sessions, cookies on web and secure storage on mobile (ADR 0005). Authorization lives in the application layer: role checks for admin use cases, ownership by construction through `/me/...` routes.
- Error handling: validate only at I/O boundaries (Zod on HTTP input, on configuration documents and on imported data); the domain throws typed domain errors; one Fastify error handler maps them to RFC 9457 problem details with a field-level `errors` list that clients show next to the field with a fix suggestion.
- Logging and observability: Fastify's built-in structured logger, with request ids; no personal data, tokens or passwords in logs; human-readable output in development. Run durations are stored with each run for the benchmark.
- Configuration and secrets: environment variables validated at startup by a Zod schema; `.env.example` documents each one; secrets live in GitHub secrets and Render environment variables, never in the repository.
- Internationalization: English only (requirements, constraints); dates and numbers formatted with the platform `Intl` APIs.
- Accessibility: WCAG 2.2 AA (NFR-7); a list view mirrors the map; automated axe checks in tests; manual keyboard, NVDA and TalkBack passes recorded in the audit.

## 7. Architecture decisions

Decisions are recorded as ADRs; see the [decision index](../adr/README.md).

## 8. Quality goals

| Priority | Quality goal | Scenario and target |
|---|---|---|
| 1 | Correctness and reproducibility | Replaying a published run with its configuration version, cohort seed and algorithm gives an identical assignment; Gale-Shapley results have 0 blocking pairs, checked in tests |
| 2 | Accessibility | Every student and admin journey completes with keyboard only and with NVDA and TalkBack; no serious or critical axe violations; Lighthouse accessibility score of 95 or higher |
| 3 | Onboarding | A developer outside the team runs the platform and all tests within 15 minutes using only the README |
| 4 | Performance | Each algorithm assigns 1,000 students to 100 destinations in under 5 seconds on the CI runner |
| 5 | Security | A student can never read or change another student's data; tests cover every student route |

## 9. Threat model

### Assets

- Student records (generated, treated as personal data): scores, wishes, results, push tokens.
- Account credentials and sessions, student and admin.
- Rule configurations and published results (integrity matters: they decide assignments).
- Deployment secrets: database URL, auth secret, deploy hook, Firebase credentials.

### Trust boundaries

- Browser or Android app to API (public internet).
- Student role to admin role inside the API.
- API to PostgreSQL (Neon) and to Expo push service.
- CI to Render and GitHub Pages (deploy credentials).

### Top threats

| Threat | Asset or boundary | Likelihood and impact |
|---|---|---|
| Broken access control: a student reads or edits another student's data, or calls admin routes (elevation of privilege) | Student records, client to API, student to admin | Likely if unchecked; high |
| Injection through API input or imported data | Database | Low with an ORM; high |
| Credential stuffing or brute force on login (spoofing) | Accounts | Medium; high for admin |
| Session theft through XSS or CSRF | Sessions | Medium; high |
| Tampering with a configuration or result after publication | Configurations, results | Low; high |
| Secret leaked in the repository or logs (information disclosure) | Deployment secrets | Medium; high |
| Vulnerable dependency | Whole system | Medium; varies |

### Mitigations

- Access control: admin routes behind a role guard; student data only through `/me/...`; integration tests for every student route assert other students' data is unreachable.
- Injection: Zod validation at the boundary; Drizzle parameterised queries only; no raw SQL string building.
- Brute force: Better Auth rate limiting on auth routes; strong password hashing (ADR 0005).
- Session theft: HTTP-only, secure, same-site cookies; Better Auth CSRF protection; React escaping and a Content Security Policy on the web app; secure storage on mobile.
- Tampering: configuration versions and published runs are immutable rows; changes create new versions; publication is an audited admin action.
- Secrets: gitleaks in pre-commit and CI, GitHub secret scanning with push protection, environment variables only, no secrets in logs.
- Dependencies: lockfile with frozen installs, Renovate, dependency audit in CI, CodeQL.

## 10. Layer rules

| Layer or module | May depend on | Must not depend on |
|---|---|---|
| `packages/domain` | Nothing outside itself (standard library only) | `apps/*`, `packages/api-client`, any framework or I/O package |
| `apps/api` application layer | `packages/domain` | API adapters, Fastify, Drizzle, Better Auth, Expo |
| `apps/api` contracts (document schemas) | `packages/domain`, Zod | Application layer, adapters, Fastify, Drizzle |
| `apps/api` adapters | Application layer, contracts, `packages/domain`, infrastructure packages | Other adapters' internals |
| `apps/web`, `apps/mobile` | `packages/api-client`, `packages/design-tokens`, `packages/domain` types only | `apps/api`, each other |
| `packages/api-client` | Generated types, `openapi-fetch` | `apps/*`, `packages/domain` |
| `packages/design-tokens` | Nothing outside itself | `apps/*`, any other package |

Enforcement: dependency-cruiser ([ADR 0015](../adr/0015-repository-tooling.md)) checks every row from `.dependency-cruiser.cjs` in `pnpm layers`, part of `pnpm check` locally and in CI; a violation fails the build. "Types only" allows `import type` and nothing else. Test files are exempt from the purity and adapter rules.

## 11. Risks and technical debt

| Item | Kind (risk or debt) | Mitigation or plan |
|---|---|---|
| Render free service spins down after 15 minutes; about one minute cold start | Risk | Warm up before demos; document in the README |
| Sourcing 100 universities with sources and licensed photos takes longer than planned | Risk | Start data collection in week 1, in parallel with code; track it on the project board |
| Better Auth has a single npm publisher | Risk | Pin exact versions; keep auth behind one adapter |
| React Native accessibility gaps compared with native Android | Risk | Manual TalkBack passes each milestone; accessibility checklist in the PR template |
| Expo, MapLibre React Native and pnpm monorepo integration | Risk | Spike in the first week; fall back to documented Expo monorepo settings |
| Drizzle and `openapi-fetch` are pre-1.0 | Risk | Exact version pins, read release notes before upgrades |
