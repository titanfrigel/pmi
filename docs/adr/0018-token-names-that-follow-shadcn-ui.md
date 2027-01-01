---
status: proposed
date: 2027-01-01
packages: []
---

# Token names that follow shadcn/ui

## Context and problem

[ADR 0016](0016-design-tokens-and-styling.md) gave the strong orange of the identity the name `accent`. shadcn/ui and React Native Reusables use that name for the discreet background of a hovered button or menu item. A component copied from either kit therefore turns solid orange on hover, and each copy has to be corrected by hand.

The corner radii have a similar problem. Our `sm`, `md` and `lg` are 8, 12 and 16 px, while the components use `rounded-md` for buttons and inputs and `rounded-xl` for cards. Copied buttons get 12 px instead of 8. Cards get Tailwind's default `rounded-xl`, 12 px, which is smaller than our `rounded-lg`.

## Decision drivers

- Official components look right when they are added, on the web and on Android.
- One name has one meaning in the code, the documentation and the components.
- No colour or radius value changes: the identity the team approved stays as it is.

## Considered options

| Option | Assessment |
|---|---|
| Rename the brand colours to `brand`, and shift the radius names to `md`, `lg` and `xl` | Chosen: copied components need no colour or radius correction; no app uses the tokens yet, so the rename breaks nothing |
| Keep the names and correct every copied component | Rejected: the correction comes back with each component and each update, and a missed one shows only on hover |
| Keep the palette names and remap `accent` in each app's stylesheet | Rejected: `accent` would mean orange in the documentation and light grey in the code |

## Decision outcome

Chosen: rename the tokens. This changes the names given in ADR 0016; the rest of that decision stands.

| ADR 0016 | Now | Value |
|---|---|---|
| `accent` | `brand` | `#C2410C` |
| `accent-strong` | `brand-strong` | `#9A3412` |
| `accent-on-ink` | `brand-on-ink` | `#FB923C` |
| `accent-tint` | `brand-tint` | `#FFEDD5` |
| `accent-tint-soft` | `brand-tint-soft` | `#FFF7ED` |
| radius `sm` | radius `md` | 8 px |
| radius `md` | radius `lg` | 12 px |
| radius `lg` | radius `xl` | 16 px |

`accent` now maps to `surface-muted`, `accent-foreground` to `ink` and `primary` to `brand`. A new semantic name, `primary-strong`, maps to `brand-strong` for links and for the hover state of the primary action.

## Consequences

- Good: hover backgrounds and corners of shadcn/ui and Reusables components follow the identity without edits.
- Good: the radius scale grows in order again, from Tailwind's 4 px `sm` to our 16 px `xl`.
- Bad: mockups and discussions from before this decision say `accent` where the code says `brand`.
- Neutral: the palette image and the PDF style guide are regenerated with the new names.

## Links

- [ADR 0016: Design tokens and styling for web and mobile](0016-design-tokens-and-styling.md)
- [Colour and typography](../identity/colour-and-type.md)
- [shadcn/ui theming](https://ui.shadcn.com/docs/theming)
