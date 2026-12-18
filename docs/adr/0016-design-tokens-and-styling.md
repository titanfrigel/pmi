---
status: accepted
date: 2026-12-17
packages: ["@pmi/design-tokens", tailwindcss, "@tailwindcss/vite", radix-ui, class-variance-authority, clsx, tailwind-merge, tw-animate-css, lucide-react, "@fontsource-variable/inter", "@fontsource-variable/space-grotesk", uniwind, "@rn-primitives/slot", "@rn-primitives/portal", "@rn-primitives/label", "@rn-primitives/dialog", "@rn-primitives/select", "@rn-primitives/checkbox", "@rn-primitives/radio-group", "@rn-primitives/separator", lucide-react-native, react-native-svg, expo-font, "@expo-google-fonts/inter", "@expo-google-fonts/space-grotesk"]
---

# Design tokens and styling for web and mobile

## Context and problem

The school identity defines one palette with checked contrast ratios, two fonts and a type scale ([colour and typography](../identity/colour-and-type.md), FR-1). The web app (Vite + React, ADR 0002) and the Android app (Expo SDK 58, React Native 0.88) must both use them, meet WCAG 2.2 AA (NFR-7) and look like the same school. Neither app has any styling library yet: the web app has one plain stylesheet, the Android app none.

Two questions need one answer: where the tokens live and how each app reads them, and how components are built: written by hand, or taken from a component kit. Fonts must load on both platforms without a call to a third-party server at run time.

## Decision drivers

- One source of truth for colours, type and spacing: a change of value reaches both apps and keeps the contrast table true.
- Accessible interactive components (dialogs, selects, checkboxes, menus) without writing their keyboard and screen reader behaviour by hand twice.
- The same component names and variants on web and Android, so the mockups map to code the same way.
- Stable releases only, compatible with Expo SDK 58 and React Native 0.88.
- Package health and licences that allow a public repository.
- Few moving parts for a three-person team.

## Considered options

| Option | Verdict |
|---|---|
| Tailwind CSS 4 on both apps; shadcn/ui on web; React Native Reusables with Uniwind on Android; a shared tokens package written as a Tailwind theme | Chosen: one theme file feeds both apps; Radix primitives give the web its accessible behaviour; Reusables follows shadcn's component names and variants on Android; every package is stable and MIT licensed |
| Same as above, with NativeWind instead of Uniwind on Android | Rejected: NativeWind 4.2.7, the stable release, is built on Tailwind CSS 3, so the web theme could not be shared as is; NativeWind 5, on Tailwind 4, is a release candidate (5.0.0-rc.2) tested on Expo SDK 57 |
| Expo UI (`@expo/ui`, Jetpack Compose) on Android | Rejected: native Material 3 components with platform accessibility, but no theme-wide brand colours or fonts (colours by Material role, shapes and fonts set per component), a Material look that does not match the web, Compose layout instead of flexbox inside its hosts, and no stable label in SDK 58 |
| React Native Reusables on both apps through react-native-web | Rejected: puts a React Native rendering layer inside a Vite SPA for no gain over shadcn/ui, which targets the DOM directly |
| Tokens package only, components written by hand with plain CSS on web and `StyleSheet` on Android | Rejected: no new dependencies, but every interactive component's keyboard, focus and screen reader behaviour would be written and tested twice, which is where accessibility defects come from |

Package health on 2026-12-16 (latest stable version, weekly downloads): `tailwindcss` 4.3.5, ~201M; `@tailwindcss/vite` 4.3.5, ~78M; `radix-ui` 1.8.4, ~31M; `class-variance-authority` 0.7.1, ~93M; `clsx` 2.1.1, ~188M; `tailwind-merge` 3.7.3, ~126M; `tw-animate-css` 1.5.0, ~54M; `lucide-react` 1.93.0, ~152M; `@fontsource-variable/inter` 5.3.2, ~16M; `@fontsource-variable/space-grotesk` 5.3.1, ~1.4M; `uniwind` 1.14.1, ~1.7M; `@rn-primitives/slot` 1.5.2, ~1.1M; `@rn-primitives/portal` 1.5.3, ~0.9M; `lucide-react-native` 1.93.0, ~4.1M; `react-native-svg` 15.16.2, ~15M; `expo-font` 58.0.12, ~18M; `@expo-google-fonts/inter` 0.4.3, ~2M; `@expo-google-fonts/space-grotesk` 0.4.1, ~0.3M; `nativewind` 4.2.7, ~2.8M; `@expo/ui` 58.1.2, ~7.8M.

## Decision outcome

Accepted on 17 December 2026 by the team: titanfrigel and michelguillaume approved it, proposed by AntoninMiranda.

Chosen: Tailwind CSS 4 on both apps, shadcn/ui on web, React Native Reusables with Uniwind on Android, fed by a shared tokens package.

### Tokens

A new workspace package, `packages/design-tokens` (`@pmi/design-tokens`), holds the values of the colour and typography page:

- `src/tokens.ts`: the source of truth, as typed constants: colours, font families, type scale, spacing, radii. JavaScript-only uses read it, such as MapLibre marker colours and the Android status bar.
- `theme.css`: a Tailwind 4 `@theme` block generated from `tokens.ts`. Both apps import it from their global stylesheet. It declares the school's names (`--color-ink`, `--color-accent`…) and the semantic names shadcn/ui and Reusables components expect, mapped onto them: `background` → `surface`, `card` → `surface-card`, `foreground` → `ink`, `primary` → `accent`, `muted-foreground` → `ink-muted`, `border` → `border`, `input` → `border-control`, `ring` → `focus`, `destructive` → `error`.
- A test computes the contrast ratio of every pair listed on the colour and typography page and fails below the WCAG threshold. A drift check fails when `theme.css` no longer matches `tokens.ts`, as `pnpm openapi` does for the API client.

The package has no runtime dependency and imports nothing from the workspace.

### Web

Tailwind CSS 4 through `@tailwindcss/vite`. Components are added with the shadcn CLI (`shadcn add`, run through `pnpm dlx`, not installed) into `apps/web/src/components/ui`, on Radix primitives (`radix-ui`), with `class-variance-authority`, `clsx`, `tailwind-merge`, `tw-animate-css` and `lucide-react` icons. The copied components are our code: they are restyled to the tokens and reviewed for WCAG 2.2 AA like any other code. Fonts come from `@fontsource-variable/inter` and `@fontsource-variable/space-grotesk`, bundled with the app.

### Android

Uniwind (Tailwind CSS 4 for React Native, free MIT version) wired into Metro. Components are added with the React Native Reusables CLI (`pnpm dlx @react-native-reusables/cli`) into `apps/mobile/components/ui`; Reusables supports Uniwind since December 2025. They use the `@rn-primitives` packages listed above, `lucide-react-native` icons on `react-native-svg`, and the same helper packages as the web (`class-variance-authority`, `clsx`, `tailwind-merge`). Fonts come from `@expo-google-fonts/inter` and `@expo-google-fonts/space-grotesk`, embedded at build time through the `expo-font` config plugin, so the app needs no network to show them. Mobile packages are installed with `pnpm exec expo install` so versions match the SDK.

The `@rn-primitives` list covers the components the mockups need: button, label, text field, dialog, select, checkbox, radio group and separator. Another primitive needs a new ADR.

## Consequences

- Both apps share one theme: changing a colour in `tokens.ts` and regenerating `theme.css` changes it everywhere, and the contrast test checks it.
- The architecture overview gains `packages/design-tokens` in its containers and layer rules: the apps may import it; it imports nothing.
- shadcn/ui and Reusables components are copied into the apps, not installed: there is no upstream update to receive, and none to break us. Updating one means running the CLI again and reviewing the diff.
- Uniwind, the `@rn-primitives` packages and `react-native-svg` contain native code or Metro integration: the Android app keeps its development build (ADR 0010), and the first build after this change must be checked on the emulator.
- The paid Uniwind Pro is not used. If its features are ever needed, its commercial licence needs its own decision.
- Accessibility on Android rests on the `@rn-primitives` code, not on a published guarantee. Checked in its source on 2026-12-16: checkbox, select and dialog triggers set their role and state (`role`, `aria-checked`, `aria-expanded`, `aria-disabled`); dialog and select contents are `aria-modal`, move the screen reader focus into themselves when they open and close on the Android back button. The label primitive does not link itself to its field: each field sets that link (`nativeID` and `aria-labelledby`). Icon-only buttons need an `accessibilityLabel`. Reusables publishes no accessibility statement and no supported Expo SDK list, so Android components are checked with TalkBack and the Android Accessibility Scanner before #39 is done.
- Light theme only. A dark theme would be a new set of values in `tokens.ts` and its own contrast checks.
- NativeWind 5 stays an option once it is stable on our Expo SDK, through a new ADR.

## Links

- [Colour and typography](../identity/colour-and-type.md)
- [shadcn/ui, Vite installation](https://ui.shadcn.com/docs/installation/vite)
- [Radix Primitives accessibility](https://www.radix-ui.com/primitives/docs/overview/accessibility)
- [React Native Reusables](https://github.com/founded-labs/react-native-reusables) and its [changelog](https://reactnativereusables.com/docs/changelog)
- [rn-primitives source](https://github.com/roninoss/rn-primitives)
- [Uniwind](https://docs.uniwind.dev/), [licence](https://github.com/uni-stack/uniwind), [Pro version](https://docs.uniwind.dev/pro-version)
- [NativeWind v5 installation](https://www.nativewind.dev/v5/getting-started/installation), [release plan](https://github.com/nativewind/nativewind/discussions/1818)
- [Expo UI](https://docs.expo.dev/versions/v58.0.0/sdk/ui/), [Jetpack Compose components](https://docs.expo.dev/versions/latest/sdk/ui/jetpack-compose/)
- [Tailwind CSS with Vite](https://tailwindcss.com/docs/installation/using-vite)
- [Fontsource](https://fontsource.org/), [Expo Google Fonts](https://github.com/expo/google-fonts)
