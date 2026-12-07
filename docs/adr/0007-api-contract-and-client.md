---
status: accepted
date: 2026-12-07
packages: [fastify-type-provider-zod, "@fastify/swagger", "@fastify/swagger-ui", openapi-typescript, openapi-fetch]
---

# API contract and client

## Context and problem

The web SPA and the Android app consume the same Fastify API (ADR 0002) and must stay in sync (FR-21). The technical documentation requires an API reference in OpenAPI with examples (FR-32). Request validation, the published reference and the client types should come from one source so they cannot drift.

## Decision drivers

- One source of truth for validation, documentation and client types.
- A client that runs on both the browser and React Native.
- Little generated code to explain and review.
- Package health.

## Considered options

| Option | Verdict |
|---|---|
| Zod route schemas → OpenAPI (`fastify-type-provider-zod`, `@fastify/swagger`, `@fastify/swagger-ui`), types generated with `openapi-typescript`, typed client `openapi-fetch` | Chosen: types-only generation, tiny runtime client, the OpenAPI document is the contract |
| Same OpenAPI source, client generated with `orval` (React Query hooks) | Rejected: less hand-written code, but more generated code to read and explain |
| Shared Zod schemas only, hand-written fetch calls | Rejected: no generated OpenAPI reference, contract drifts from the code |

Package health on 2026-12-07: `fastify-type-provider-zod` 7.0.0, last published 2026-06-24, ~2.5M weekly downloads; `@fastify/swagger` 9.9.5, ~5.3M; `@fastify/swagger-ui` 6.1.5, ~2.6M; `openapi-typescript` 7.13.0 and `openapi-fetch` 0.17.0, last published 2026-06-15, ~20M each; `orval` 8.52.0, ~4.9M.

## Decision outcome

Chosen: Zod schemas on every Fastify route generate the OpenAPI document, served with Swagger UI in development and exported as a committed file. `openapi-typescript` generates types from that file into a shared package, and web and mobile call the API through `openapi-fetch`.

## Consequences

- CI checks that the committed OpenAPI file matches the routes, so the contract cannot drift silently.
- `openapi-fetch` is pre-1.0: pin the exact version.
- Data fetching and caching on top of the client is decided in ADR 0008.

## Links

- [fastify-type-provider-zod](https://github.com/turkerdev/fastify-type-provider-zod)
- [@fastify/swagger](https://github.com/fastify/fastify-swagger)
- [openapi-typescript and openapi-fetch](https://openapi-ts.dev/)
- [ADR 0002: Core stack](0002-core-stack.md)
