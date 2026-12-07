# International Mobility Platform

A web platform and an Android app for a fictional engineering school that assigns its 1,000 fourth-year students to 100 real partner universities, using configurable, versioned rules and two assignment algorithms. Built as an educational project.

> **Educational project: fictional partnerships.** The universities are real; the school, its partnerships and all students are fictional and generated.

## Purpose

The administration must assign every student a destination that respects their ordered wishes and profile, under rules it can change without a developer, and must be able to explain and replay every result. See the [requirements](docs/product/requirements.md) for detail.

## Quick start

The toolchain is being set up; exact prerequisites and commands land here with the first tooling change. The target is one command that installs dependencies, starts PostgreSQL in Docker Compose, runs migrations and loads the demo data, and an Expo development build for the Android emulator.

## Commands

The commands below are the planned entry points; they are added with the repository tooling and are not available yet.

| Command | What it does |
|---|---|
| `pnpm check` | Runs the `check` entry point: lint, format check, type check, layer rules and all tests. CI runs the same command. |
| `pnpm dev` | Starts the API and the web app with demo data. |
| `pnpm test` | Runs all tests. |

## Documentation

- [Requirements](docs/product/requirements.md)
- [Architecture overview](docs/architecture/overview.md)
- [Architecture decision records](docs/adr/README.md)
- [Contributing](CONTRIBUTING.md)
- [Security policy](SECURITY.md)

## Use of AI tools

AI coding assistants are used for code, tests, documentation drafts and research on university data. Every AI-produced data point is checked against and linked to a real source, and all AI-assisted code goes through the same tests and pull request review as the rest. This section lists the tools and their uses as the project progresses.
