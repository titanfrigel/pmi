import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type * as React from "react";
import { cn } from "#lib/utils";

const buttonVariants = cva(
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border border-transparent text-center text-body font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary-strong",
        destructive: "border-destructive bg-card text-destructive hover:bg-error-tint",
        outline: "border-input text-foreground hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary-strong underline underline-offset-4 hover:decoration-2",
      },
      // Nothing under 44 px (NFR-7): the xs and sm sizes of shadcn/ui are left out.
      size: {
        default: "min-h-11 px-5 py-2 has-[>svg]:px-4",
        lg: "min-h-12 px-6 py-2.5 has-[>svg]:px-5",
        icon: "size-11",
      },
    },
    compoundVariants: [
      // A link sits in a sentence, so it takes no more room than its text.
      { variant: "link", size: "default", className: "min-h-0 border-0 p-0" },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
