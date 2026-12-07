---
status: accepted
date: 2026-12-07
packages: []
---

# Hosting for the web platform

## Context and problem

Every merge to `main` must update an online environment automatically, on a free hosting offer (NFR-5). The deployable unit is the Fastify API, which also serves the built web SPA, plus a PostgreSQL database (ADR 0004). There is no budget; availability is best effort.

## Decision drivers

- Free tier with no expiry before the end of January 2027 defence.
- Automatic deploy from GitHub after CI passes.
- Managed PostgreSQL that does not expire or delete data.
- Secrets kept in the hosting provider and GitHub secrets.

## Considered options

| Option | Verdict |
|---|---|
| Render free web service + Neon free PostgreSQL | Chosen: 512 MB / 0.1 CPU, 750 instance hours per month, auto-deploys and deploy hooks; Neon Free is permanent, no card, 1 GB storage, 100 CU-hours per project, scale to zero after 5 minutes |
| Render free web service + Render free PostgreSQL | Rejected: free Render Postgres expires 30 days after creation and is deleted after a 14-day grace period |
| Railway Free | Rejected: $5/month credit, 0.5 GB volume, conflicting statements on managed Postgres availability on Free |
| Fly.io | Rejected: credit card required; Postgres from $4/month |
| Koyeb | Rejected: no free web service tier on the pricing page |
| Supabase (database only) | Rejected: free projects pause after one week of inactivity |

Facts from the vendors' pricing and docs pages, fetched 2026-12-07 (see Links).

## Decision outcome

Chosen: a Render free web service running the Fastify API and serving the web SPA, with the database on Neon Free. GitHub Actions triggers the Render deploy hook after CI passes on `main`; database migrations run during the deploy.

## Consequences

- Render free services spin down after 15 minutes without traffic and take about one minute to start: warm up the site before a demo.
- 750 instance hours per month cover one always-used service; spun-down time does not count.
- The deploy hook URL and the Neon connection string are secrets (GitHub secrets and Render environment variables), never committed.
- Regions for EU data residency are not stated on the pricing pages; data is fictional, so this is acceptable.
- Exit path: the app is a standard Node service and the database plain PostgreSQL, portable to any host.

## Links

- [Render pricing](https://render.com/pricing), [Render free instances](https://render.com/docs/free), [Render deploy hooks](https://render.com/docs/deploy-hooks)
- [Neon pricing](https://neon.com/pricing)
- [Railway pricing](https://railway.com/pricing), [Fly.io pricing](https://docs.fly.io/about/pricing), [Koyeb pricing](https://www.koyeb.com/pricing), [Supabase pricing](https://supabase.com/pricing)
- [ADR 0004: Database and data access](0004-database-and-orm.md)
