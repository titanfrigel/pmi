# Foundations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A runnable, checked, documented monorepo skeleton: workspace tooling, the API, web, mobile, domain and api-client packages wired end to end with no features, CI/CD, the documentation site, the repository files and the GitHub settings, released as `v0.1.0`.

**Architecture:** pnpm workspaces with `apps/api` (Fastify, hexagonal `application` and `adapters`), `apps/web` (Vite + React SPA served by the API in production), `apps/mobile` (Expo, Android, development build), `packages/domain` (pure) and `packages/api-client` (generated from the API's OpenAPI document). One `pnpm check` entry point runs everything CI runs. See [the architecture overview](../architecture/overview.md).

**Tech Stack:** TypeScript, Node.js LTS, pnpm, Fastify, Zod, Drizzle, PostgreSQL (Docker Compose locally, Neon in production), Vite, React, React Router, Expo / React Native, VitePress, GitHub Actions, Render. Repository tooling comes from ADR 0015 (Task 1).

**Spec:** [docs/product/requirements.md](../product/requirements.md), [docs/architecture/overview.md](../architecture/overview.md), ADRs 0002–0014 in [docs/adr/](../adr/README.md).

## Team of three

- This plan is executed by one member; the other two start on parallel tracks that do not touch the workspace tooling: university data sourcing and the school identity (their own plans). `main` and `dev` are pushed right after Task 1 so they can branch from `dev`.
- Until Task 13 adds rulesets, nobody pushes to `main` or `dev` directly; all work goes through PRs.
- Shared conventions all three rely on are in place before feature work starts: `pnpm check`, hooks, PR and issue templates, CODEOWNERS, the project board.

**Out of scope:** every feature (auth, catalogue, data, wishes, rules engine, algorithms, admin, map, notifications, school identity). They get their own plans. Better Auth, TanStack Query, MapLibre and expo-notifications are not installed here.

## Global Constraints

- Every direct dependency is listed in an accepted ADR's `packages:` before it is installed; installs use the package manager's documented command, never hand-edited versions.
- Node version: the Active LTS line confirmed in Task 1; pnpm version pinned in `package.json`.
- Workspace package names: `@pmi/api`, `@pmi/web`, `@pmi/mobile`, `@pmi/domain`, `@pmi/api-client`.
- All code, docs and UI text in English. The notice text is exactly: `Educational project: fictional partnerships` followed by `« Projet pédagogique : partenariats fictifs »` marked `lang="fr"` on web.
- Integration branch `dev`; this work lands through one PR `chore/foundations` → `dev`, then a release PR `dev` → `main`.
- TypeScript `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` in every package.
- No secrets in the repository: `.env` is gitignored; `.env.example` documents every variable.
- `pnpm check` must pass on Windows (the team's machines) and on Ubuntu CI.
- `packages/domain` has no runtime dependencies.
- Conventional Commits; no AI attribution in commits, PRs or docs (the README's AI section is the declared exception).
- Team of three: every PR into `dev` or `main` needs one approving review from another team member; the history must show who did what, so each member commits under their own GitHub identity.

## Review Focus

- Windows contributor: `pnpm check`, `pnpm dev` and `pnpm test` run in PowerShell without a POSIX shell; scripts are Node or pnpm, never `sh` (verified in Task 2 and Task 12).
- Missing or invalid environment variable: the API exits at startup with a message naming the variable, not a stack trace from deep inside (test in Task 4).
- Docker not running or database unreachable: `GET /api/health/ready` returns 503 problem details and the startup log names the database; migrations failing stop the start with a non-zero exit (tests in Task 5).
- API changed but client not regenerated: `pnpm check` fails on OpenAPI drift (Task 6).
- Android emulator cannot reach `localhost`: the mobile API base URL defaults to `http://10.0.2.2:3000` in development and is overridable with `EXPO_PUBLIC_API_URL` (test in Task 8).

---

### Task 1: Repository tooling decision (ADR 0015)

Interactive: run the `repo-standards` bundled decision through the decision gate. No code.

**Files:**
- Create: `docs/adr/0015-repository-tooling.md`
- Modify: `docs/adr/README.md` (regenerated)

**Interfaces:**
- Produces: the accepted tool list used by Tasks 2–12. Candidates below are the TypeScript profile defaults; if ADR 0015 picks an alternative, later tasks use the ADR's tool in the same role.

- [ ] **Step 1: Verify each candidate against its official docs and the npm registry** (version, last publish, weekly downloads, maintainers). Candidates:
  - Toolchain: `.node-version` + `devEngines` in `package.json`; pnpm supply-chain settings in `pnpm-workspace.yaml` (`minimumReleaseAge`, `trustPolicy`, `strictDepBuilds`, `blockExoticSubdeps`, `allowBuilds`).
  - Format and lint: `@biomejs/biome`. Types: `typescript` (already ADR 0002).
  - Tests: `vitest`, `@vitest/coverage-v8`; web: `@testing-library/react`, `@testing-library/user-event`, `jsdom`, `vitest-axe` (or `axe-core` directly); mobile: `jest`, `jest-expo`, `@testing-library/react-native` (Expo's documented runner).
  - Unused code: `knip`. Layer rules: `dependency-cruiser`.
  - Hooks: `lefthook` (alternatives `pre-commit`, `husky`) running gitleaks and Biome on staged files.
  - Secrets: gitleaks binary in CI (S1). Docs checks: `markdownlint-cli2`, lychee (GitHub Action).
  - Audit: `pnpm audit --audit-level high --prod` (D7). Renovate (D1). CodeQL default setup (S2). OpenSSF Scorecard action (S5).
  - Release: release-please action (V3, V4); versioning SemVer (V1).
  - Runtime support: `@fastify/static` (API serves the web build), `tsx` (API dev runner), PostgreSQL image for Docker Compose (version from the official image page).
  - Mobile CI build: `expo prebuild --platform android` + Gradle `assembleRelease` on Ubuntu, Continuous Native Generation (`android/` gitignored); verify release signing defaults in Expo docs.
  - Optional items offered once: T2 end-to-end tool (`@playwright/test` with `@axe-core/playwright`), R3 CODEOWNERS (recommended: three maintainers, one owner per area so review requests route automatically), R6 shared VS Code settings and extensions (recommended: three people on the same formatter setup), A3 observability, C3 runbooks, D5 licence allowlist.
  - Also asked: the three members' GitHub usernames and who owns which area (`apps/api` and `packages/domain`, `apps/web`, `apps/mobile`, `data/`, `docs/`), for CODEOWNERS and the board.
  - Also asked: project licence (MIT recommended) and `CODE_OF_CONDUCT.md` (Contributor Covenant 2.1).
- [ ] **Step 2: Present one bundled table** (concern, candidate, alternative, reason, package health, source URL with fetch date) and stop for the user's answer.
- [ ] **Step 3: Write ADR 0015** with `status: accepted` and every approved package in `packages:`; regenerate the index:

Run: `node <plugin root>/scripts/adr-index.mjs .`
Expected: `adr-index: wrote …docs/adr/README.md`

- [ ] **Step 4: Publish `main` and `dev` for the team** (ask first: it pushes to GitHub and creates a branch): `git push -u origin main`, `git switch -c dev`, `git push -u origin dev`. Ask whether to invite the two other members as collaborators now (they need write access to push branches).
- [ ] **Step 5: Create the work branch and commit**

```bash
git switch -c chore/foundations
git add docs/adr docs/plans
git commit -m "docs(adr): record repository tooling"
```

### Task 2: Workspace root and quality baseline

**Files:**
- Create: `.node-version`, `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml` (generated), `biome.json`, `tsconfig.base.json`, `.editorconfig`, `.gitattributes`, `knip.json`
- Modify: `.gitignore`

**Interfaces:**
- Produces: root scripts `check`, `test`, `lint`, `format`, `typecheck`; `tsconfig.base.json` that every package `extends`; workspace globs `apps/*`, `packages/*`.

- [ ] **Step 1: Initialise the workspace with pnpm** (`pnpm init`, then set `"private": true`, `"type": "module"`, `devEngines`/`packageManager` per ADR 0015 with pnpm's own commands). `pnpm-workspace.yaml` lists `apps/*` and `packages/*` and the approved supply-chain settings.
- [ ] **Step 2: Install root dev tools** from ADR 0015 with `pnpm add -Dw -E <packages>`.
- [ ] **Step 3: Write config files.** `.editorconfig` and `.gitattributes` from the checklist (R4). `tsconfig.base.json`: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`, `module`/`moduleResolution` `NodeNext`, `target` matching the Node LTS. `.gitignore` adds `node_modules/`, `dist/`, `coverage/`, `.env`, `apps/mobile/android/`, `apps/mobile/.expo/`, `docs/.vitepress/dist/`, `docs/.vitepress/cache/`, editor folders (`.vscode/` except shared files if R6 is chosen, `.idea/`). Biome excludes `.github/scripts/senior-standards/`, generated client types and build output.
- [ ] **Step 4: Write the root scripts.** `check` runs, in order, `biome ci .`, `pnpm -r typecheck`, `knip`, the layer-rules command (added in Task 9), `pnpm -r test`. `test` runs `pnpm -r test`. No `sh`-only syntax.
- [ ] **Step 5: Verify on Windows**

Run: `pnpm check`
Expected: exit 0 with no workspaces yet (Biome and Knip pass, recursive scripts report no projects).

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore: set up pnpm workspace and quality tooling"
```

### Task 3: Domain package skeleton

**Files:**
- Create: `packages/domain/package.json`, `packages/domain/tsconfig.json`, `packages/domain/vitest.config.ts`, `packages/domain/src/index.ts`, `packages/domain/src/errors.ts`
- Test: `packages/domain/src/errors.test.ts`

**Interfaces:**
- Produces: `class DomainError extends Error { readonly code: string; constructor(code: string, message: string) }` exported from `@pmi/domain`. The API maps it to 422 problem details (Task 4). Feature plans subclass it.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest";
import { DomainError } from "./errors.js";

describe("DomainError", () => {
  it("keeps its code and message and is an Error", () => {
    const error = new DomainError("wish.duplicate", "A destination appears twice.");
    expect(error).toBeInstanceOf(Error);
    expect(error.code).toBe("wish.duplicate");
    expect(error.message).toBe("A destination appears twice.");
    expect(error.name).toBe("DomainError");
  });
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `pnpm --filter @pmi/domain test`
Expected: FAIL, cannot resolve `./errors.js`.

- [ ] **Step 3: Implement `DomainError` in `packages/domain/src/errors.ts`**, re-export from `src/index.ts`. `package.json` has scripts `test` (`vitest run --coverage`) and `typecheck` (`tsc --noEmit`), `exports` pointing at `src/index.ts` for workspace consumers, and no `dependencies`.
- [ ] **Step 4: Run tests and the full check**

Run: `pnpm --filter @pmi/domain test` then `pnpm check`
Expected: PASS; check exits 0.

- [ ] **Step 5: Commit**

```bash
git add packages/domain pnpm-lock.yaml
git commit -m "feat(domain): add domain package with DomainError"
```

### Task 4: API skeleton, configuration, errors and OpenAPI

**Files:**
- Create: `apps/api/package.json`, `apps/api/tsconfig.json`, `apps/api/vitest.config.ts`, `apps/api/src/config.ts`, `apps/api/src/app.ts`, `apps/api/src/server.ts`, `apps/api/src/adapters/http/problem-details.ts`, `apps/api/src/adapters/http/error-handler.ts`, `apps/api/src/adapters/http/health-routes.ts`, `apps/api/scripts/export-openapi.ts`, `apps/api/openapi.json` (generated, committed)
- Test: `apps/api/src/config.test.ts`, `apps/api/src/adapters/http/error-handler.test.ts`, `apps/api/src/adapters/http/health-routes.test.ts`

**Interfaces:**
- Consumes: `DomainError` from `@pmi/domain`.
- Produces:
  - `type AppConfig = { nodeEnv: "development" | "test" | "production"; port: number; host: string; databaseUrl: string; logLevel: "fatal" | "error" | "warn" | "info" | "debug" | "trace"; webDistDir: string | undefined }`
  - `loadConfig(env: Record<string, string | undefined>): AppConfig`; defaults `port` 3000, `host` `0.0.0.0`, `logLevel` `info`; throws `ConfigError` listing every invalid variable by name.
  - `type ReadinessProbe = { check(): Promise<void> }` (port, `apps/api/src/application/ports/readiness.ts`; implemented in Task 5).
  - `buildApp(deps: { config: AppConfig; readiness: ReadinessProbe }): Promise<FastifyInstance>`; all routes under the `/api` prefix; Zod type provider and `@fastify/swagger` registered; Swagger UI at `/api/docs` when `nodeEnv` is not `production`.
  - `type ProblemDetails = { type: string; title: string; status: number; detail?: string; errors?: { field: string; message: string; suggestion?: string }[] }`, sent with `Content-Type: application/problem+json`.
  - Routes: `GET /api/health` → 200 `{ status: "ok" }`.
  - Script `openapi:export` writes `apps/api/openapi.json` (OpenAPI 3.1, sorted keys, trailing newline).

- [ ] **Step 1: Install** the ADR 0002/0007 packages and the ADR 0015 dev runner into `@pmi/api` with `pnpm --filter @pmi/api add -E …` and `add -D -E …`.
- [ ] **Step 2: Write the failing config tests**

```ts
it("applies defaults", () => {
  expect(loadConfig({ DATABASE_URL: "postgres://u:p@localhost:5432/pmi" })).toMatchObject({
    nodeEnv: "development", port: 3000, host: "0.0.0.0", logLevel: "info", webDistDir: undefined,
  });
});
it("names every invalid variable", () => {
  const error = (() => { try { loadConfig({ PORT: "abc" }); } catch (e) { return e; } })();
  expect(error).toBeInstanceOf(ConfigError);
  expect((error as ConfigError).message).toContain("DATABASE_URL");
  expect((error as ConfigError).message).toContain("PORT");
});
```

- [ ] **Step 3: Write the failing HTTP tests** using `app.inject`:
  - `GET /api/health` → 200, body `{ status: "ok" }`.
  - `GET /api/nope` → 404, `content-type` starts with `application/problem+json`, body `{ type: "about:blank", title: "Not Found", status: 404 }`.
  - A test-only route registered on the built app that throws `new DomainError("x.y", "Bad thing")` → 422, body `{ title: "Unprocessable Content", status: 422, detail: "Bad thing", type: "urn:pmi:problem:x.y" }`.
  - A test-only route with a Zod body schema `{ email: z.string().email() }` posted `{ email: "nope" }` → 400 with `errors: [{ field: "email", message: expect.any(String) }]`.
  - An unexpected `Error("boom")` → 500 with `detail` absent (no internal message leaked).
- [ ] **Step 4: Run them and see them fail**

Run: `pnpm --filter @pmi/api test`
Expected: FAIL, modules not found.

- [ ] **Step 5: Implement** `config.ts` (Zod schema over `process.env` names `NODE_ENV`, `PORT`, `HOST`, `DATABASE_URL`, `LOG_LEVEL`, `WEB_DIST_DIR`), `problem-details.ts`, `error-handler.ts` (one `setErrorHandler` plus `setNotFoundHandler`), `health-routes.ts`, `app.ts`. `server.ts` loads config with `loadConfig(process.env)`, prints `ConfigError` messages and exits 1, then listens. Scripts: `dev` (`tsx watch src/server.ts`), `build` (`tsc -p tsconfig.build.json`), `start` (`node dist/server.js`), `test`, `typecheck`, `openapi:export`.
- [ ] **Step 6: Run tests, export OpenAPI, run check**

Run: `pnpm --filter @pmi/api test`, `pnpm --filter @pmi/api openapi:export`, `pnpm check`
Expected: PASS; `apps/api/openapi.json` contains `"/api/health"`; check exits 0.

- [ ] **Step 7: Commit**

```bash
git add apps/api pnpm-lock.yaml
git commit -m "feat(api): add Fastify app with config, problem details and health route"
```

### Task 5: Database baseline and readiness

**Files:**
- Create: `compose.yaml`, `.env.example`, `apps/api/drizzle.config.ts`, `apps/api/src/adapters/persistence/database.ts`, `apps/api/src/adapters/persistence/schema/index.ts`, `apps/api/src/adapters/persistence/migrate.ts`, `apps/api/drizzle/` (generated migrations folder)
- Modify: `apps/api/src/app.ts`, `apps/api/src/adapters/http/health-routes.ts`, `apps/api/src/server.ts`
- Test: `apps/api/src/adapters/http/health-routes.test.ts`, `apps/api/src/adapters/persistence/database.integration.test.ts`

**Interfaces:**
- Consumes: `ReadinessProbe`, `AppConfig`, `buildApp` from Task 4.
- Produces:
  - `createDatabase(url: string): { db: NodePgDatabase; readiness: ReadinessProbe; close(): Promise<void> }` (`readiness.check()` runs `select 1`).
  - `runMigrations(url: string): Promise<void>` applying `apps/api/drizzle/`.
  - Route `GET /api/health/ready` → 200 `{ status: "ok", database: "ok" }`, or 503 problem details `{ title: "Service Unavailable", status: 503, detail: "Database unreachable" }`.
  - Script `db:generate` (`drizzle-kit generate`), `db:migrate`; `server.ts` runs `runMigrations` before `listen` and exits 1 on failure with a log line naming the step.
  - `compose.yaml` service `db`: PostgreSQL image from ADR 0015, port `5432`, database `pmi`, user `pmi`, password `pmi` (local only), named volume, healthcheck `pg_isready`.
  - `.env.example`: `DATABASE_URL=postgres://pmi:pmi@localhost:5432/pmi`, `PORT=3000`, `LOG_LEVEL=info`, `NODE_ENV=development`, each with a one-line comment.

- [ ] **Step 1: Write the failing route tests** with fake probes: a probe resolving → 200 `{ status: "ok", database: "ok" }`; a probe rejecting → 503 with the body above.
- [ ] **Step 2: Write the failing integration test** (skipped unless `DATABASE_URL` is set): `runMigrations(url)` resolves twice in a row (idempotent) and `createDatabase(url).readiness.check()` resolves.
- [ ] **Step 3: Run them and see them fail**

Run: `docker compose up -d db` then `pnpm --filter @pmi/api test`
Expected: FAIL on the new tests.

- [ ] **Step 4: Implement** with the `pg` driver and Drizzle; the schema module starts empty and exports nothing until the first feature adds tables, so generate no migration yet (the migrations folder is created by `drizzle-kit` on first generate; `runMigrations` treats a missing folder as nothing to apply).
- [ ] **Step 5: Run tests and check**

Run: `pnpm --filter @pmi/api test`, `pnpm check`
Expected: PASS; check exits 0.

- [ ] **Step 6: Commit**

```bash
git add compose.yaml .env.example apps/api pnpm-lock.yaml
git commit -m "feat(api): add PostgreSQL connection, migrations runner and readiness route"
```

### Task 6: API client package and OpenAPI drift check

**Files:**
- Create: `packages/api-client/package.json`, `packages/api-client/tsconfig.json`, `packages/api-client/src/index.ts`, `packages/api-client/src/schema.d.ts` (generated, committed), `scripts/check-openapi.mjs`
- Test: `packages/api-client/src/index.test.ts`
- Modify: root `package.json` (`check` gains `node scripts/check-openapi.mjs`)

**Interfaces:**
- Consumes: `apps/api/openapi.json`.
- Produces: `createApiClient(options: { baseUrl: string; fetch?: typeof fetch }): Client<paths>` from `@pmi/api-client`; `export type { paths, components }`. Script `generate` runs `openapi-typescript ../../apps/api/openapi.json -o src/schema.d.ts`.

- [ ] **Step 1: Write the failing test**: a fake `fetch` returning `Response.json({ status: "ok" })`; `await createApiClient({ baseUrl: "http://x", fetch }).GET("/api/health")` yields `data` equal to `{ status: "ok" }` and the fake was called with URL `http://x/api/health`; `expectTypeOf(data).toEqualTypeOf<{ status: "ok" } | undefined>()`.
- [ ] **Step 2: Run it and see it fail**

Run: `pnpm --filter @pmi/api-client test`
Expected: FAIL.

- [ ] **Step 3: Implement** `createApiClient` on `openapi-fetch`, run `generate`, and write `scripts/check-openapi.mjs`: re-runs `openapi:export` and `generate` into a temp dir and fails with `OpenAPI drift: run "pnpm openapi" and commit the result` when either differs from the committed files. Root script `openapi` runs both generators.
- [ ] **Step 4: Verify the drift check**: change the health response schema temporarily, run `pnpm check`, expect the drift message and exit 1; revert, expect exit 0.
- [ ] **Step 5: Commit**

```bash
git add packages/api-client scripts/check-openapi.mjs package.json pnpm-lock.yaml
git commit -m "feat(api-client): add generated typed client and OpenAPI drift check"
```

### Task 7: Web app shell, served by the API in production

**Files:**
- Create: `apps/web/package.json`, `apps/web/tsconfig.json`, `apps/web/vite.config.ts`, `apps/web/index.html`, `apps/web/src/main.tsx`, `apps/web/src/app/router.tsx`, `apps/web/src/app/layout.tsx`, `apps/web/src/app/fictional-notice.tsx`, `apps/web/src/pages/home-page.tsx`, `apps/web/src/pages/not-found-page.tsx`, `apps/web/src/styles.css`, `apps/web/src/test/setup.ts`
- Test: `apps/web/src/app/layout.test.tsx`, `apps/web/src/app/router.test.tsx`
- Modify: `apps/api/src/app.ts` (static files), `apps/api/src/adapters/http/health-routes.test.ts` or a new `static-routes.test.ts`

**Interfaces:**
- Consumes: nothing from other packages yet; the home page shows static text, and `@pmi/api-client` is added when the first feature calls the API.
- Produces: `createAppRouter(): Router` with routes `/` → `HomePage`, `*` → `NotFoundPage`, both inside `Layout`. Vite dev server proxies `/api` to `http://localhost:3000`. When `webDistDir` is set, the API serves it with `@fastify/static` and returns `index.html` for unknown non-`/api` GET paths (SPA fallback); unknown `/api/*` still returns problem details 404.

- [ ] **Step 1: Create the app** with Vite's React TypeScript template command in `apps/web`, then remove template demo assets and install React Router and the test packages from ADR 0015.
- [ ] **Step 2: Write the failing tests**
  - Layout renders a skip link `Skip to main content` targeting `#main`, a `<main id="main" tabindex="-1">`, and a footer containing `Educational project: fictional partnerships` and an element with `lang="fr"` whose text is `« Projet pédagogique : partenariats fictifs »`.
  - `/` renders a level-1 heading; `/does-not-exist` renders the level-1 heading `Page not found` and a link back to `/`.
  - Each rendered route has no axe violations (`expect(await axe(container)).toHaveNoViolations()`).
  - On route change, focus moves to `<main>` (WCAG 2.4.3).
  - API: with `webDistDir` pointing at a temp dir holding `index.html`, `GET /some/page` → 200 HTML, `GET /api/nope` → 404 problem details.
- [ ] **Step 3: Run them and see them fail**

Run: `pnpm --filter @pmi/web test`, `pnpm --filter @pmi/api test`
Expected: FAIL.

- [ ] **Step 4: Implement**; styles respect `prefers-reduced-motion` and a visible focus outline; no colours beyond neutral defaults until the school identity plan. Root script `dev` runs `docker compose up -d db` then the API and web dev servers in parallel with `pnpm -r --parallel dev`; root `build` builds web then API.
- [ ] **Step 5: Run tests, build, check**

Run: `pnpm --filter @pmi/web test`, `pnpm build`, `pnpm check`
Expected: PASS; `apps/web/dist/index.html` exists; check exits 0.

- [ ] **Step 6: Commit**

```bash
git add apps/web apps/api package.json pnpm-lock.yaml
git commit -m "feat(web): add accessible app shell served by the API"
```

### Task 8: Mobile app shell (Android, development build)

**Files:**
- Create: `apps/mobile/` from the Expo create command, then `apps/mobile/app.config.ts`, `apps/mobile/src/config.ts`, `apps/mobile/src/components/fictional-notice.tsx`, the home screen file the Expo Router template uses (or `App.tsx` if no router is chosen)
- Test: `apps/mobile/src/config.test.ts`, `apps/mobile/src/components/fictional-notice.test.tsx`

**Interfaces:**
- Produces: `getApiBaseUrl(env: { EXPO_PUBLIC_API_URL?: string }, isDev: boolean): string` returning `EXPO_PUBLIC_API_URL` when set, else `http://10.0.2.2:3000` in development, else throws `Error("EXPO_PUBLIC_API_URL is required in release builds")`. `FictionalNotice` component. Scripts `test`, `typecheck`, `android` (`expo run:android`), `prebuild` (`expo prebuild --platform android --clean`).

- [ ] **Step 1: Create the app** with Expo's documented create command inside the workspace, follow the Expo monorepo guide for pnpm (verify the linker and Metro settings it prescribes), set Android as the only platform and the package id `org.pmi.mobility` in `app.config.ts`.
- [ ] **Step 2: Write the failing tests**
  - `getApiBaseUrl({}, true)` → `http://10.0.2.2:3000`; `getApiBaseUrl({ EXPO_PUBLIC_API_URL: "https://x" }, false)` → `https://x`; `getApiBaseUrl({}, false)` throws the message above.
  - `FictionalNotice` renders both notice texts and has `accessibilityRole="text"`; the French text has `accessibilityLanguage="fr"`.
- [ ] **Step 3: Run them and see them fail**

Run: `pnpm --filter @pmi/mobile test`
Expected: FAIL.

- [ ] **Step 4: Implement**; the home screen shows a heading and `FictionalNotice`; text uses default font scaling (no `allowFontScaling={false}`).
- [ ] **Step 5: Build and run on the emulator**

Run: `pnpm --filter @pmi/mobile prebuild`, then `pnpm --filter @pmi/mobile android`
Expected: the app installs and opens on the Android emulator; TalkBack reads the heading and the notice.

- [ ] **Step 6: MapLibre spike, not merged.** On a throwaway branch `spike/maplibre-expo` from this commit, install `@maplibre/maplibre-react-native` (ADR 0010), render one map with the OpenFreeMap style, prebuild and run. Record the outcome (works / settings needed / blocked) in the PR description of Task 13, then delete the branch.
- [ ] **Step 7: Run check and commit**

Run: `pnpm check`
Expected: exit 0.

```bash
git add apps/mobile package.json pnpm-workspace.yaml pnpm-lock.yaml
git commit -m "feat(mobile): add Expo Android app shell"
```

### Task 9: Layer rules (A1)

**Files:**
- Create: `.dependency-cruiser.cjs` (or the ADR 0015 tool's config)
- Modify: root `package.json` (`check` gains the layer command, before tests)

**Interfaces:**
- Consumes: the table in `docs/architecture/overview.md` section 10.
- Produces: forbidden rules named `domain-is-pure`, `application-only-domain`, `apps-no-api-internals`, `apps-not-each-other`, `client-no-apps-or-domain`, plus `no-circular`.

- [ ] **Step 1: Write the rules** from section 10: `packages/domain/src` may import only itself; `apps/api/src/application` may import only itself and `@pmi/domain`; `apps/web` and `apps/mobile` may not import `apps/api` or each other; `packages/api-client` may not import `apps/*` or `@pmi/domain`.
- [ ] **Step 2: Prove each rule fails when broken**: add a temporary `import "fastify"` in `packages/domain/src/errors.ts`, run `pnpm check`, expect a `domain-is-pure` violation and exit 1; repeat with an `apps/web` import of `apps/api/src/app.ts` (`apps-no-api-internals`); revert both.
- [ ] **Step 3: Run check and commit**

Run: `pnpm check`
Expected: exit 0.

```bash
git add .dependency-cruiser.cjs package.json pnpm-lock.yaml
git commit -m "chore: enforce architecture layer rules"
```

### Task 10: Documentation site and docs checks

**Files:**
- Create: `docs/.vitepress/config.ts`, `docs/index.md`, `docs/user-guide/index.md`, `docs/technical/index.md`, `.markdownlint-cli2.jsonc`, `lychee.toml`
- Modify: root `package.json` (scripts `docs:dev`, `docs:build`, `lint:md`; `check` gains `lint:md`)

**Interfaces:**
- Produces: a VitePress site with `srcDir` `docs`, excluding `docs/plans/**` and `docs/subject/**`, base path `/pmi/`, local search on, nav entries User guide, Technical documentation, Decisions; sidebar groups Product (requirements), Architecture (overview), Decisions (ADR index). `docs/index.md` carries the fictional-partnerships notice.

- [ ] **Step 1: Install VitePress** (ADR 0013) and `markdownlint-cli2` (ADR 0015) as root dev dependencies.
- [ ] **Step 2: Write the config and the three index pages**; the user guide and technical index pages list the sections the requirements name (FR-31, FR-32) as headings with one sentence each on what will be there and which plan adds it.
- [ ] **Step 3: Build and lint**

Run: `pnpm docs:build`, `pnpm lint:md`
Expected: build succeeds with no dead-link errors; markdownlint reports 0 errors (fix existing docs where it reports, without changing accepted ADR content beyond formatting).

- [ ] **Step 4: Run check and commit**

Run: `pnpm check`
Expected: exit 0.

```bash
git add docs .markdownlint-cli2.jsonc lychee.toml package.json pnpm-lock.yaml
git commit -m "docs: add VitePress documentation site and Markdown checks"
```

### Task 11: Repository files, templates, hooks and dependency check

**Files:**
- Create: `.github/CODEOWNERS` (if R3 is accepted), `.vscode/settings.json` and `.vscode/extensions.json` (if R6 is accepted), `LICENSE`, `CODE_OF_CONDUCT.md`, `CHANGELOG.md` (release-please header only), `.github/pull_request_template.md`, `.github/PULL_REQUEST_TEMPLATE/release.md`, `.github/ISSUE_TEMPLATE/bug.yml`, `.github/ISSUE_TEMPLATE/feature.yml`, `.github/ISSUE_TEMPLATE/task.yml`, `.github/ISSUE_TEMPLATE/config.yml`, `lefthook.yml` (or the ADR 0015 hook manager's file), `.github/scripts/senior-standards/` (vendored)
- Modify: `README.md`, `CONTRIBUTING.md`, `AGENTS.md`

**Interfaces:**
- Produces: issue forms with required fields (bug: steps, expected, actual, platform web/android; feature: problem, proposal, acceptance criteria, linked FR; task: description, done when) and default labels `bug`, `enhancement`, `task`; hooks: pre-commit runs gitleaks on staged changes and Biome on staged files; root script `prepare` installs hooks.

- [ ] **Step 1: Copy templates**: PR template from `<plugin root>/skills/repo-standards/templates/pull_request_template.md`, adding a checklist line for accessibility (keyboard, labels, contrast, screen reader) and one for data sources; release template from `templates/release.md`.
- [ ] **Step 2: Write LICENSE and CODE_OF_CONDUCT** per the ADR 0015 answers (contact: the repository's private vulnerability reporting link for conduct reports too, or a team address the user gives).
- [ ] **Step 3: Install and configure the hook manager**; verify by staging a file containing a fake AWS key pattern from gitleaks' docs and running `git commit`: expect the hook to block it; unstage and delete the file.
- [ ] **Step 4: Vendor the dependency check**

Run: `node <plugin root>/scripts/vendor-dependency-check.mjs .` then `node .github/scripts/senior-standards/core/dependency-check.mjs --base main`
Expected: exit 0 (every direct dependency is in an accepted ADR). Exclude the folder from Biome, Knip, markdownlint and coverage.

- [ ] **Step 5: Update docs**: README Quick start (prerequisites: Node LTS via the pinned version, Corepack, Docker Desktop, Android Studio emulator; commands: `corepack enable`, `pnpm install`, `cp .env.example .env` with the PowerShell equivalent `Copy-Item .env.example .env`, `pnpm dev`, `pnpm test`, mobile `pnpm --filter @pmi/mobile android`), Commands table with the real scripts, docs site and CI badge placeholders replaced in Task 12; CONTRIBUTING `check`, hook install, versioning (SemVer, release-please), branch strategy; AGENTS Commands and Layout to match reality.
- [ ] **Step 6: Run check and commit**

Run: `pnpm check`
Expected: exit 0.

```bash
git add -A
git commit -m "chore: add repository files, templates, hooks and dependency check"
```

### Task 12: CI/CD workflows and Renovate

**Files:**
- Create: `.github/workflows/ci.yml`, `.github/workflows/pr-title.yml`, `.github/workflows/gitleaks.yml`, `.github/workflows/dependency-check.yml`, `.github/workflows/scorecard.yml`, `.github/workflows/release-please.yml`, `.github/workflows/deploy.yml`, `.github/workflows/docs.yml`, `.github/workflows/links.yml`, `release-please-config.json`, `.release-please-manifest.json`, `renovate.json`

**Interfaces:**
- Produces job names used as required checks in Task 13: `check`, `build-android`, `pr-title / lint`, `gitleaks`, `dependency-check`. Secrets used: `RENDER_DEPLOY_HOOK_URL`. Artifact name: `pmi-android-apk`.

- [ ] **Step 1: Write the workflows**, every action pinned by full SHA with its version in a comment, `permissions: {}` at workflow level and minimal per job (S3):
  - `ci.yml` on `pull_request` into `dev` and `main` and `push` to `main`: job `check` (Ubuntu, PostgreSQL service container, `DATABASE_URL` env, `pnpm install --frozen-lockfile`, `pnpm audit signatures`, `pnpm audit --audit-level high --prod`, `pnpm check`, `pnpm build`, `pnpm docs:build`); job `build-android` (Java and Android SDK setup actions, `pnpm --filter @pmi/mobile prebuild`, Gradle `assembleRelease`, upload `app-release.apk` as `pmi-android-apk`).
  - `pr-title.yml`, `dependency-check.yml` and `gitleaks.yml` from checklist items V2, D6 and S1 (gitleaks binary, PR commit range).
  - `scorecard.yml` (S5) on push to `main` and weekly; `links.yml` runs lychee weekly and on PRs touching `docs/**`.
  - `release-please.yml` on push to `main` (V3/V4, SemVer, `CHANGELOG.md`, tags `vX.Y.Z`).
  - `deploy.yml` on push to `main` after `ci` succeeds (`workflow_run`): `curl` the `RENDER_DEPLOY_HOOK_URL` secret.
  - `docs.yml` on push to `main`: build VitePress, deploy to GitHub Pages (`pages: write`, `id-token: write` on the deploy job only).
- [ ] **Step 2: Write `renovate.json`** from checklist D1 with `matchDepTypes` `["devDependencies"]`, `baseBranches` `["dev"]`.
- [ ] **Step 3: Lint the workflows locally** with the tool ADR 0015 chose for workflow linting, or by pushing in Task 13 and reading the run; there is no other local runner.
- [ ] **Step 4: Commit**

```bash
git add .github renovate.json release-please-config.json .release-please-manifest.json
git commit -m "ci: add CI, security, release, docs and deploy workflows"
```

### Task 13: GitHub, hosting and project board setup

Each setting below changes the account or repository: ask before each one, name what changes, never batch them under one yes. Account creation on Render and Neon is done by the user.

**Interfaces:**
- Consumes: job names from Task 12.

- [ ] **Step 1: Push and open the PR**: push `chore/foundations` (`main` and `dev` already exist from Task 1), open the PR into `dev` with the repository PR template and the spike outcome from Task 8, and request a review from another team member.
- [ ] **Step 2: Wait for the first CI run on the PR**; fix until `check`, `build-android`, `pr-title / lint`, `gitleaks` and `dependency-check` pass. Read the exact check names from the run.
- [ ] **Step 3: Repository settings, one question each**: default `GITHUB_TOKEN` read-only; rulesets on `main` (PRs required with 1 approving review, stale approvals dismissed on push, code owner review if R3 is on, merge commits allowed, required checks from Step 2, block force pushes and deletions) and on `dev` (same review rules, squash only, linear history, required checks); visibility public (after gitleaks passes on the full history); secret scanning and push protection; CodeQL default setup; Pages source GitHub Actions; private vulnerability reporting; Renovate app install.
- [ ] **Step 4: Hosting, done by the user with documented steps**: create the Neon project (database `pmi`), create the Render web service from the repository with build command `corepack enable && pnpm install --frozen-lockfile && pnpm build`, start command `pnpm --filter @pmi/api start`, environment `DATABASE_URL` (Neon), `NODE_ENV=production`, `WEB_DIST_DIR=../web/dist` relative to the API package, auto-deploy off; copy the deploy hook URL into the repository secret `RENDER_DEPLOY_HOOK_URL`. Record these steps in `docs/technical/index.md` under Operations.
- [ ] **Step 5: Project board** (ask first): create a GitHub Projects board linked to the repository with Status (Todo, In progress, In review, Done), milestones `M1 Foundations`, `M2 Data and identity`, `M3 Core engine`, `M4 Student and admin`, `M5 Mobile`, `M6 Accessibility and docs` with due dates up to the defence, labels (`area:api`, `area:web`, `area:mobile`, `area:domain`, `area:data`, `area:docs`, `a11y`, `good first issue`), one issue per future plan with an assignee, and an iteration or milestone per issue so the board shows who does what and when.
- [ ] **Step 6: Merge** the foundations PR into `dev` after review by a team member.
- [ ] **Step 7: Team onboarding check**: each of the two other members pulls `dev`, follows the README on their own machine, runs `pnpm install`, `pnpm check` and `pnpm dev`, and installs the hooks; every friction point becomes an issue.

### Task 14: First release and newcomer test

- [ ] **Step 1: Open the release PR** `dev` → `main` with the release template (`?template=release.md`), listing PRs from `git log main..dev`; merge after review.
- [ ] **Step 2: Verify delivery**: release-please opens its release PR on `main`; merge it to tag `v0.1.0` and update `CHANGELOG.md`; bring `main` back into `dev` through a PR. Check: Render serves `https://<service>.onrender.com/api/health` → `{ "status": "ok" }` and `/api/health/ready` → `database: "ok"`; the web shell loads with the notice; the docs site is live on GitHub Pages; the CI run on `main` has the `pmi-android-apk` artifact and it installs on the emulator.
- [ ] **Step 3: README links**: add the live URL, the docs URL and the CI badge; commit through a `docs/readme-links` PR into `dev`.
- [ ] **Step 4: Newcomer test**: someone outside the team clones on a clean machine, follows only the README, and has the platform and all tests running in under 15 minutes. Record the time and every friction point as issues labelled `good first issue` or `area:docs`.
