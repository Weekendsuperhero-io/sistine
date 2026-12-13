"use client";

import { Check } from "@phosphor-icons/react";
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import * as React from "react";

import { type MaterialAxisProps, type MaterialProps, materialSurface, splitAxisProps } from "@/lib/material";
import { cn } from "@/lib/utils";

/* Role: bordered adaptive glass, edged in the page's ink. The glass edge is a near-white rim that
   vanishes on light themes, so an empty box drew no line; the ink edge reads wherever text does. */
const ROLE: MaterialProps = {
  border: true,
  borderColor: "ink",
};

const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root> &
    MaterialAxisProps & {
      variant?: "default" | "glass";
    }
>(({ className, variant = "glass", ...props }, ref) => {
  const [axes, rest] = splitAxisProps(props);
  /* `glow` rides the CHECKED state on toggles — kept out of the materialSurface forward below. */
  const m = materialSurface(variant === "default" ? null : ROLE, {
    ...axes,
    glow: undefined,
  });

  return (
    <CheckboxPrimitive.Root
      ref={ref}
      data-slot="checkbox"
      data-material={m?.["data-material"]}
      className={cn(
        m?.className,
        /* rounded-[4px], not rounded-sm: --radius-sm is 16px, which drew the 16px box as a circle, a radio's shape. */
        "peer h-4 w-4 shrink-0 rounded-[4px] border shadow transition-shadow focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground",
        m === null && "border-primary",
        /* Checked is solid primary under its own ink (the measured --primary / --primary-foreground pair), not
           glass: `bg-none` lifts the glass stack, whose 70% floor otherwise paints over the colour. As glass,
           a ticked box stood off the surface by 1.2–1.3:1 and its mark off the fill by 1.3–1.8:1. */
        m !== null && "data-[state=checked]:bg-none [--glass-border-ink-default-a:0.8]",
        axes.glow && "data-[state=checked]:glass-glow transition duration-200",
        className,
      )}
      {...rest}
    >
      <CheckboxPrimitive.Indicator data-slot="checkbox-indicator" className={cn("flex items-center justify-center text-current")}>
        <Check weight="bold" className="size-3" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
});
Checkbox.displayName = CheckboxPrimitive.Root.displayName;

export { Checkbox };
