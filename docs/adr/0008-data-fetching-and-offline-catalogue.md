---
status: accepted
date: 2026-12-07
packages: ["@tanstack/react-query", "@tanstack/react-query-persist-client", "@tanstack/query-async-storage-persister", expo-sqlite, expo-image]
---

# Data fetching and offline catalogue

## Context and problem

Web and mobile fetch the catalogue, wishes and results through the typed client (ADR 0007). The mobile app must show the catalogue offline (FR-27), including filters (FR-17) and photos. The catalogue holds 100 universities, so its full data set is small.

## Decision drivers

- Shared caching and request-state handling on web and mobile.
- Offline catalogue with filters and photos, with minimal sync code.
- Package health.

## Considered options

| Option | Verdict |
|---|---|
| TanStack Query on web and mobile; on mobile, the query cache persisted to `expo-sqlite` storage; filters in memory; photos cached on disk by `expo-image` | Chosen: same data layer on both platforms, offline for free once the catalogue query is persisted |
| Explicit local SQLite catalogue with custom sync | Rejected: more control, but sync code is unjustified for 100 records |

Package health on 2026-12-07: `@tanstack/react-query` 5.108.6, ~97M weekly downloads; `@tanstack/react-query-persist-client` 5.108.6, ~5.6M; `@tanstack/query-async-storage-persister` 5.108.6, ~2.9M; `expo-sqlite` 58.0.18, ~3.7M; `expo-image` 58.0.19, ~8.5M.

## Decision outcome

Chosen: TanStack Query on web and mobile. The mobile app persists the catalogue queries through the async-storage persister backed by `expo-sqlite` storage, filters the cached list in memory, and caches photos to disk with `expo-image`.

## Consequences

- That `expo-sqlite`'s key-value storage can back the persister is unverified; it is checked against the Expo docs at install time. If it cannot, a separate decision picks the storage backend.
- Wishes and results require a connection; the app says so clearly when offline.
- Cache invalidation follows catalogue updates through query keys and a catalogue version.

## Links

- [TanStack Query](https://tanstack.com/query/latest)
- [TanStack Query persistence](https://tanstack.com/query/latest/docs/framework/react/plugins/persistQueryClient)
- [expo-sqlite](https://docs.expo.dev/versions/latest/sdk/sqlite/)
- [expo-image](https://docs.expo.dev/versions/latest/sdk/image/)
- [ADR 0007: API contract and client](0007-api-contract-and-client.md)
