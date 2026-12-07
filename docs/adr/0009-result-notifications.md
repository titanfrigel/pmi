---
status: accepted
date: 2026-12-07
packages: [expo-notifications]
---

# Result notifications on mobile

## Context and problem

The mobile app must notify the student when results are published (FR-28). Publication is an administrator action in the web app (FR-25), so the API must push a notification to registered Android devices.

## Decision drivers

- Minimal native setup in an Expo app.
- No paid service.
- Server side callable from the Fastify API.

## Considered options

| Option | Verdict |
|---|---|
| `expo-notifications` with Expo's push service, called by the API over HTTP | Chosen: one Expo module on mobile, a plain HTTP call on the server |
| Direct FCM with `firebase-admin` on the server | Rejected: no intermediate service, but more setup and a heavier server SDK |

Package health on 2026-12-07: `expo-notifications` 58.1.11, last published 2026-12-02, ~11.1M weekly downloads.

## Decision outcome

Chosen: `expo-notifications` on mobile; the app registers its Expo push token with the API after login, and publishing results makes the API send one notification per student through Expo's push service over HTTP.

## Consequences

- Android still needs a Firebase project for FCM credentials, configured in the Expo project; credentials are secrets, never committed.
- Expo push service limits and pricing are unverified; checked at install time.
- Push tokens are personal data and are deleted on logout.

## Links

- [Expo push notifications](https://docs.expo.dev/push-notifications/overview/)
- [expo-notifications](https://docs.expo.dev/versions/latest/sdk/notifications/)
