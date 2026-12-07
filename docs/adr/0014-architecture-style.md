---
status: accepted
date: 2026-12-07
packages: []
---

# Architecture style

## Context and problem

The core of the platform is pure domain logic: the rules engine (ADR 0011), two assignment algorithms with a stability checker (ADR 0012) and a seeded student generator. It must be deterministic, replayable (NFR-6), heavily tested (NFR-10) and benchmarked without infrastructure (NFR-1). Around it sit several I/O concerns: HTTP (Fastify), PostgreSQL (Drizzle), authentication (Better Auth), push notifications (Expo) and data import.

## Decision drivers

- Pure, dependency-free domain for testing, replay and benchmarks.
- Infrastructure replaceable behind interfaces (auth, push, hosting).
- A dependency direction simple enough to enforce in CI.
- Proportionate ceremony for a three-person, eight-week project.

## Considered options

| Option | Verdict |
|---|---|
| Hexagonal (ports and adapters) for the API and the shared domain | Chosen: domain isolated in its own package; infrastructure as adapters behind ports |
| Feature-sliced | Rejected: natural for CRUD areas, but the algorithms and rules engine cut across features and would need a shared core anyway |
| Layered | Rejected: domain logic drifts into handlers and data access, hurting replay and tests |
| Clean / onion | Rejected: most ceremony; overkill for the scope |

## Decision outcome

Chosen: hexagonal architecture for the API and the shared domain. Layers and allowed dependencies:

- `domain`: entities, rules engine, algorithms, stability checker, generator; imports nothing outside itself.
- `application`: use cases and port interfaces; imports only `domain`.
- `adapters`: HTTP routes, persistence, auth, push, import; implement ports; import `application` and `domain`.
- Web and mobile apps: feature folders; talk to the API only through the generated client, never import server packages.

The layer-enforcement tool is chosen later through the decision gate when CI is set up.

## Consequences

- Mapping code between database rows, HTTP schemas and domain types.
- The domain can be tested and benchmarked in isolation, and replay needs only the stored inputs.
- Dependency rules are enforced in CI; a violation fails the build.

## Links

- [Alistair Cockburn, Hexagonal architecture](https://alistair.cockburn.us/hexagonal-architecture/)
- [Architecture overview](../architecture/overview.md)
- [ADR 0011: Rules engine representation](0011-rules-engine-representation.md)
- [ADR 0012: Assignment algorithms](0012-assignment-algorithms.md)
