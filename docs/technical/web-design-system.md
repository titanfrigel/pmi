# Web design system

The web app uses [shadcn/ui](https://ui.shadcn.com/) components in the `new-york` style, on Radix primitives and Tailwind CSS 4. Their colours, type and corners come from `packages/design-tokens`. The reasons are in [ADR 0016](../adr/0016-design-tokens-and-styling.md) and [ADR 0018](../adr/0018-token-names-that-follow-shadcn-ui.md); the identity itself is on the [colour and typography](../identity/colour-and-type.md) page.

## Where things are

| Path in `apps/web` | Content |
|---|---|
| `components.json` | Settings of the shadcn command |
| `src/styles.css` | Tailwind, fonts, theme, focus ring and the `on-ink` utility |
| `src/components/ui` | Components copied from shadcn/ui, then adapted |
| `src/components` | Our own components, built from the ones above |
| `src/lib/utils.ts` | `cn`, which joins class names |

## Components

| Component | Use |
|---|---|
| `Button` | Actions. One `default` button per view; `outline`, `secondary` and `ghost` for the others, `destructive` to delete. With `asChild`, it gives a link the look of a button. |
| `Button variant="link"` | A link in a sentence, always underlined. |
| `TextField` | A text input with its label, hint and error. |
| `NativeSelect` | The browser's own list of choices, with a `NativeSelectOption` per choice. Put it in a `Field` with a `FieldLabel`. |
| `Card` | A white block on the page background. Put a heading element inside `CardTitle`, which is a plain `div`. |
| `PageBand` | The navy band that opens every page, with its level-1 heading. It also sets the title of the browser tab. `compact` makes it lower and leaves the motif out, so that a list or a record starts higher on the page. |

An error in `TextField` needs a message and a fix. Both are linked to the input, and a screen reader announces them when they appear:

```tsx
<TextField
  label="Email address"
  type="email"
  error={{
    message: "This address is incomplete.",
    fix: "Add the part after @, such as lea@example.org.",
  }}
/>
```

## On a navy background

Put the `on-ink` class on the block. It sets the navy background and gives the components inside it the colours made for it: a light orange button with navy text, light orange links and focus ring. The components need no other class. Cards and text fields stay on light backgrounds.

## Adding a shadcn/ui component

1. In `apps/web`, run `pnpm dlx shadcn@latest add <component>`.
2. Replace `from "cn"` with `from "#lib/utils"` in the new file, and remove the `cn` package the command added to `package.json`. Our version knows the names of our type scale.
3. Remove `outline-none` and the `focus-visible:` classes, so that the focus ring of `styles.css` shows.
4. Use our text sizes (`text-body`, `text-body-s`) and keep every target at least 44 px high. Remove the `dark:` classes: the identity is light only.
5. Check that each text and background pair is in the [contrast table](../identity/colour-and-type.md#contrast).
6. Run `pnpm exec biome check --write apps/web` from the root. Any other package the command installed needs an accepted ADR.
