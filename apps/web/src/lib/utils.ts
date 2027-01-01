import { typeScale } from "@pmi/design-tokens";
import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Without our type scale, tailwind-merge takes `text-body` for a colour and drops it next to `text-foreground`.
const twMerge = extendTailwindMerge({
  extend: { theme: { text: Object.keys(typeScale) } },
});

/** Joins class names; when two set the same property, the last one wins. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
