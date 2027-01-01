# Technical documentation

The technical reference for the platform (FR-32). Sections without content yet name the plan that adds them.

## Architecture and decisions

The [architecture overview](../architecture/overview.md) and the [decision records](../adr/README.md).

## Data model and field dictionary

[Data model](data-model.md): the tables, their fields and their meaning.

## Rules engine

[Rules engine](rules-engine.md): the configuration format with a commented example, how scores and rankings are computed, and the procedure to add a criterion.

## Assignment algorithms

[Assignment algorithms](algorithms.md): Gale-Shapley and Boston, a worked example, the stability check, their complexity and measured results.

## Web design system

[Web design system](web-design-system.md): the components of the web app, how they use the design tokens, and how to add one.

## API reference

The OpenAPI document generated from the API (`apps/api/openapi.json`), browsable at `/api/docs` outside production.

## Data collection and photo licences

How university data was collected, its sources and the licence of every photo; added with the university dataset.

## Student generator

The generator's parameters and seeding; added with the generator.

## Mobile architecture and offline handling

The Android app's structure, the offline catalogue and notifications; added with the mobile features.

Known accessibility gap, to resolve in the accessibility audit (M6): React Native implements `accessibilityLanguage` on iOS only, so TalkBack reads the French part of the fictional-school notice with the English voice (WCAG 3.1.2 Language of Parts). The prop stays on the notice for the day React Native supports it on Android; the audit decides between a native locale span and a documented exception.

## Operations

The accessibility audit is added with the audit. The hosted services, their accounts and limits are listed in [External services](external-services.md).

### Configuration

The API reads its configuration from environment variables, validated at start-up; `.env.example` lists them for local development.

| Variable | Purpose | Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | required |
| `BETTER_AUTH_SECRET` | Signs the session cookies; at least 32 random characters, for example from `openssl rand -base64 32`. Changing it signs everyone out | required |
| `BETTER_AUTH_URL` | Address of the web app as people open it; sign-in from any other origin is refused | required |
| `DEMO_PASSWORD` | Password, 12 to 128 characters, of the demo accounts `student@demo.example` and `admin@demo.example` | required |
| `NODE_ENV` | `development`, `test` or `production`; production hides `/api/docs` and sends the session cookie over HTTPS only | `development` |
| `PORT`, `HOST` | Listening address | `3000`, `0.0.0.0` |
| `LOG_LEVEL` | Fastify log level | `info` |
| `WEB_DIST_DIR` | Web build served by the API, relative to `apps/api` | unset: API only |

The API applies pending database migrations at start-up, then creates the demo accounts that are missing. It leaves existing ones alone, so changing `DEMO_PASSWORD` later does not change their password.

### Sign-in

[Better Auth](https://www.better-auth.com/docs) handles `POST /api/auth/sign-in/email` and `POST /api/auth/sign-out`. Its other endpoints, such as sign-up and password change, are not exposed. A route opens to chosen roles with `onRequest: app.requireRole("admin")`, which answers 401 or 403 and sets `request.user`.

Sign-in is limited to 3 attempts in 10 seconds per client address, counted in the memory of the API process. The address comes from the `CF-Connecting-IP` header: [every request to Render passes through Cloudflare](https://render.com/docs/uptime-best-practices), which [sets it](https://developers.cloudflare.com/fundamentals/reference/http-headers/#cf-connecting-ip). Behind another proxy, change the header in `apps/api/src/adapters/auth/auth.ts`; without it, all clients share one counter in production.

### CI/CD

- Every pull request runs `check` (`pnpm check` with a PostgreSQL service, then the builds), `build-android` (release APK, artifact `pmi-android-apk`), `gitleaks`, `dependency-check` and `pr-title`. All are required by the `main` and `dev` rulesets.
- `dev` takes squash merges only; `main` takes merge commits from release pull requests.
- On `main`, release-please opens a release pull request; merging it tags the version and updates `CHANGELOG.md`.
- When CI passes on a push to `main`, the `deploy` workflow calls the Render deploy hook, and the `docs` workflow publishes this site to GitHub Pages.

### Deployment

The API and the web app run as one Render web service; the database is on Neon ([ADR 0006](../adr/0006-hosting.md)). A repository admin sets them up once:

1. **Neon**: create a project named `pmi` in AWS Europe Central 1 (Frankfurt) with PostgreSQL 18, a database and a role both named `pmi`, and copy its pooled connection string.
2. **Render**: create a web service from the repository, branch `main`, region Frankfurt (next to the database), with:
   - Runtime: Node. Render reads the Node version from `.node-version`.
   - Build command: `npm install --global --prefix "$HOME/.local" pnpm@12.26.0 && export PATH="$HOME/.local/bin:$PATH" && pnpm install --frozen-lockfile && pnpm build`. Render's global Node folder is read-only, so pnpm goes into a user prefix placed first on `PATH`, where the build's nested `pnpm` calls find it too.
   - Start command: `cd apps/api && NODE_ENV=production node dist/server.js`
   - Environment: `DATABASE_URL` (the Neon string), `WEB_DIST_DIR=../web/dist`, `BETTER_AUTH_SECRET` (a new random value), `BETTER_AUTH_URL` (the public `https://` address of the service) and `DEMO_PASSWORD`. Without them, the API does not start. `NODE_ENV` is set in the start command, not here, so the build still installs development dependencies.
   - Health check path: `/api/health/ready`.
   - Auto-deploy: off, so only a green CI run on `main` deploys.
3. Copy the service's deploy hook URL into the repository secret `RENDER_DEPLOY_HOOK_URL`.

### Repository secrets and variables

| Name | Kind | Used by | Purpose |
|---|---|---|---|
| `RENDER_DEPLOY_HOOK_URL` | secret | `deploy` | Triggers the Render deploy |
| `RELEASE_PLEASE_TOKEN` | secret | `release-please` | Fine-grained token for this repository only (contents, issues and pull requests: read and write) so release pull requests run CI |
| `ANDROID_UPLOAD_KEYSTORE_BASE64` | secret | `build-android` | Base64 of the upload keystore |
| `ANDROID_UPLOAD_STORE_PASSWORD`, `ANDROID_UPLOAD_KEY_ALIAS`, `ANDROID_UPLOAD_KEY_PASSWORD` | secrets | `build-android` | Keystore password, key alias and key password |
| `EXPO_PUBLIC_API_URL` | variable | `build-android` | API URL compiled into the APK, for example the Render service URL |

Without the keystore secrets, the APK is signed with the debug key and CI shows a warning. This is the current setup, and it is accepted for the demo: the APK is installed directly, not through a store. Moving to an upload key later means uninstalling the app before installing the new build, because Android refuses an update signed with another key.

To create the upload keystore, with the JDK's `keytool`:

```sh
keytool -genkeypair -v -keystore upload.keystore -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

Store its base64 (`base64 -w0 upload.keystore`, or `[Convert]::ToBase64String([IO.File]::ReadAllBytes("upload.keystore"))` in PowerShell) in `ANDROID_UPLOAD_KEYSTORE_BASE64`, keep the file outside the repository, and never commit it.
