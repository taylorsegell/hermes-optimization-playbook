// Source: arkitect-ui/components/arkitect-ui/primitives/badge.tsx (with its [data-slot="arkitect-badge"] rules from system/styles.css inlined)
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const arkitectBadgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--arkitect-radius-badge)] border px-1.5 py-0.5 font-mono text-[11px] leading-[1.3] tabular-nums transition-[background-color,border-color,color] duration-150 motion-reduce:transition-none",
  {
    variants: {
      variant: {
        outline:
          "border-[color:var(--arkitect-border-strong)] text-[color:var(--arkitect-text-muted)]",
        accent:
          "border-[color:var(--arkitect-accent-text)] text-[color:var(--arkitect-accent-text)] before:size-[5px] before:bg-[var(--arkitect-accent)] before:content-['']",
      },
    },
    defaultVariants: { variant: "outline" },
  },
);

export type ArkitectBadgeProps = React.ComponentProps<"span"> &
  VariantProps<typeof arkitectBadgeVariants>;

export function ArkitectBadge({ className, variant, ...props }: ArkitectBadgeProps) {
  return (
    <span
      data-slot="arkitect-badge"
      data-variant={variant ?? "outline"}
      className={cn(arkitectBadgeVariants({ variant }), className)}
      {...props}
    />
  );
}
