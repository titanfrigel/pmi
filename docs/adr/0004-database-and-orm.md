---
status: accepted
date: 2026-12-07
packages: [drizzle-orm, drizzle-kit, pg, "@types/pg"]
---

# Database and data access

## Context and problem

The platform stores universities with sourced fields, generated students, wishes, versioned rule configurations, simulation runs and published assignments (FR-3 to FR-25a). Configurations must be immutable once used and replayable (FR-12, NFR-6), and administrators add criteria without code changes (FR-11), so part of the data is semi-structured. The API is TypeScript (ADR 0002) and needs typed, migration-managed access.

## Decision drivers

- Relational integrity for students, wishes, destinations and assignments.
- Semi-structured, versioned rule configurations (JSON).
- Type safety end to end, with schemas reusable for validation.
- Versioned migrations that run in CI and on deploy.
- Free managed hosting availability.
- Package health.

## Considered options

| Option | Verdict |
|---|---|
| PostgreSQL + Drizzle ORM (`drizzle-kit` migrations, `pg` driver) | Chosen: TypeScript-first, close to SQL, migrations included, JSONB for configurations |
| PostgreSQL + Prisma | Rejected: separate schema language and generate step; a major version (8.0) is in release candidate during the project |
| PostgreSQL + Kysely | Rejected: query builder only; migrations and schema typing need extra work |
| SQLite | Rejected: weaker fit for JSONB queries and managed free hosting alongside the API |

Package health on 2026-12-07: `drizzle-orm` 0.45.4 and `drizzle-kit` 0.31.11, last published 2026-11-20, ~53M and ~44M weekly downloads, 4 npm maintainers; `pg` 8.23.1, last published 2026-09-30, ~113M weekly downloads; `@types/pg` 8.23.1, ~110M weekly downloads; `@prisma/client` 7.10.1, ~25.6M weekly downloads; `kysely` 0.29.9, ~34M weekly downloads.

## Decision outcome

Chosen: PostgreSQL with Drizzle ORM and the `pg` driver, because it keeps the schema in TypeScript, stays close to SQL for the assignment and statistics queries, and handles migrations with `drizzle-kit`. Rule configurations are stored as JSONB documents, validated by Zod, in immutable versioned rows.

## Consequences

- Drizzle is pre-1.0: pin exact versions and read release notes before upgrading.
- Local development runs PostgreSQL in Docker Compose; production uses Neon (ADR 0006).
- Migrations are committed and applied automatically on deploy.
- Exit path: the schema is plain PostgreSQL, so another ORM or query builder can be adopted without data migration.

## Links

- [Drizzle ORM](https://orm.drizzle.team/)
- [node-postgres](https://node-postgres.com/)
- [ADR 0002: Core stack](0002-core-stack.md)
- [ADR 0006: Hosting](0006-hosting.md)
