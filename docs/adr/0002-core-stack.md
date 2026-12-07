---
status: accepted
date: 2026-12-07
packages: [typescript, fastify, zod, react, react-dom, vite, "@vitejs/plugin-react", react-router, expo, react-native]
---

# Core stack: language, API, web and mobile

## Context and problem

The platform needs an API, a web app (student and admin areas) and a native Android app for the student area that consumes the same API (FR-21, FR-26). A team of three must deliver it, with 100 hand-sourced universities, an accessibility audit and full documentation, in about eight weeks (defence end of January 2027). Every member must be able to explain any part of the code. The subject forbids wrapped web apps on mobile and requires the stack to be justified.

## Decision drivers

- Delivery cost for three people in eight weeks, leaving time for data sourcing, accessibility and documentation.
- Web and mobile stay in sync on wishes (FR-21): shared contracts reduce drift.
- Native mobile components with TalkBack support, dynamic text sizes and 48 dp targets (NFR-7).
- An OpenAPI reference for the API (FR-32).
- Newcomer setup in under 15 minutes (NFR-8): fewer toolchains is better.
- Package health and maintenance.

## Considered options

| Option | Verdict |
|---|---|
| A. TypeScript monorepo: Fastify API, Vite + React SPA, Expo / React Native Android | Chosen: one language and toolchain; shared types, validation schemas and generated API client between web and mobile; React Native renders native views |
| B. TypeScript API and web, Kotlin Jetpack Compose Android | Rejected: best native accessibility, but two toolchains and no shared contracts for a short deadline |
| C. Kotlin backend (Ktor or Spring), React web, Compose Android | Rejected: the web stays TypeScript, so still two languages, with higher setup cost |
| D. Python FastAPI, React web, Compose Android | Rejected: three ecosystems and no shared code |

API framework, within option A:

| Option | Verdict |
|---|---|
| Fastify with Zod schemas as the single source for validation, OpenAPI and client types | Chosen: light, mature, one schema drives validation, docs and types |
| NestJS with `@nestjs/swagger` | Rejected: decorator and DI ceremony; the architecture style provides the structure instead |
| Hono with zod-openapi | Rejected: edge-oriented; thinner ecosystem for sessions and auth on Node |

Web framework, within option A:

| Option | Verdict |
|---|---|
| Vite + React single-page app with React Router | Chosen: static build, simple deploy; everything is behind login, so no SSR or SEO need |
| Next.js | Rejected: adds a second server runtime and hosting constraints with no requirement needing SSR |

Package health on 2026-12-07 (npm registry, last-week downloads):

| Package | Version | Last publish | Weekly downloads |
|---|---|---|---|
| typescript | 7.0.2 | 2026-12-07 | ~474M |
| fastify | 5.12.8 | 2026-11-02 | ~25.4M |
| zod | 4.6.7 | 2026-10-12 | ~474M |
| react, react-dom | 19.3.1 | 2026-12-07 | ~288M, ~272M |
| vite | 8.4.1 | 2026-12-02 | ~309M |
| @vitejs/plugin-react | 6.3.1 | 2026-12-02 | ~153M |
| react-router | 8.5.3 | 2026-11-24 | ~86M |
| expo | 58.1.1 | 2026-12-02 | ~18.9M |
| react-native | 0.88.2 | 2026-12-07 | ~23.7M |

## Decision outcome

Chosen: option A, a TypeScript monorepo with a Fastify API, a Vite + React SPA using React Router, and an Expo / React Native app targeting Android. Fastify route schemas are written in Zod and drive request validation, the OpenAPI document and the API client shared by web and mobile. Versions are pinned by the package manager at install time.

## Consequences

- One language, one test runner and one lint setup across the repository; shared packages for domain types and the API client.
- React Native accessibility needs explicit attention (accessibility labels and roles, font scaling, touch target sizes) and manual TalkBack testing.
- Android only: the Android SDK and an emulator are a newcomer prerequisite, documented in the README.
- Follow-up decisions: package manager and monorepo tooling, Zod-to-OpenAPI integration and client generation, database and ORM, authentication, offline storage and push notifications, map libraries, hosting.
- Exit path: the API contract is OpenAPI, so a native Kotlin client could replace the Expo app later without API changes.

## Links

- [Requirements](../product/requirements.md)
- [ADR 0001: Record architecture decisions](0001-record-architecture-decisions.md)
- [npm registry](https://www.npmjs.com/), [npm downloads API](https://api.npmjs.org/downloads/point/last-week/fastify)
- [Fastify](https://fastify.dev/), [Vite](https://vite.dev/), [React Router](https://reactrouter.com/), [Expo](https://docs.expo.dev/), [React Native accessibility](https://reactnative.dev/docs/accessibility)
