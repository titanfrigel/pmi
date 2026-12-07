---
status: accepted
date: 2026-12-07
packages: [better-auth, "@better-auth/expo"]
---

# Authentication and sessions

## Context and problem

Students and administrators have separate accounts; permissions are checked server-side and a student can neither read nor change another student's data (FR-29). Passwords must be hashed, sessions secure and the OWASP Top 10 addressed (NFR-3). Both the web SPA and the Expo Android app authenticate against the same Fastify API (ADR 0002). Accounts are seeded with the demo data; no self sign-up or social login is required.

## Decision drivers

- Secure session handling without writing it ourselves (cookies, CSRF, rate limiting, password hashing).
- Works for both the browser (cookies) and the mobile app (secure token storage).
- Roles for student and administrator.
- Integration with Drizzle and PostgreSQL (ADR 0004).
- Package health.

## Considered options

| Option | Verdict |
|---|---|
| Better Auth with its Drizzle adapter and Expo integration | Chosen: email and password, secure sessions, rate limiting, CSRF protection, roles, cookies on web and secure storage on mobile |
| Own implementation: `@fastify/session` + `@node-rs/argon2` | Rejected: small scope and very explainable, but we would own session security, CSRF and the mobile token flow, where OWASP findings typically come from |

Package health on 2026-12-07: `better-auth` 1.7.30, last published 2026-12-07, ~21.4M weekly downloads, one npm publisher; `@better-auth/expo` 1.7.30, ~2.2M weekly downloads; `@fastify/session` 11.2.1, ~263k weekly downloads; `@node-rs/argon2` 2.2.2, ~3.4M weekly downloads.

## Decision outcome

Chosen: Better Auth, mounted in the Fastify API with the Drizzle adapter, with `@better-auth/expo` on the mobile side. Authorisation (role checks and ownership checks on every student resource) stays in our own API layer.

## Consequences

- Single npm publisher on a critical path: pin exact versions, review release notes, and keep Better Auth behind a small auth module so it can be replaced.
- Better Auth owns its tables; they are part of the Drizzle schema and migrations.
- Authorisation remains our responsibility and is covered by tests (a student accessing another student's wishes must fail).

## Links

- [Better Auth](https://www.better-auth.com/docs)
- [Better Auth Expo integration](https://www.better-auth.com/docs/integrations/expo)
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [ADR 0004: Database and data access](0004-database-and-orm.md)
