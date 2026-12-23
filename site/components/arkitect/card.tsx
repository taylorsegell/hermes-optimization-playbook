// Source: arkitect-ui/components/arkitect-ui/primitives/card.tsx (hover spring dropped, as system/styles.css does)
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const arkitectCardVariants = cva(
  "relative flex flex-col overflow-hidden rounded-[var(--arkitect-radius-card)] border border-[color:var(--arkitect-card-edge)] bg-[var(--arkitect-surface)] text-[color:var(--arkitect-text)]",
  {
    variants: {
      padding: { none: "p-0", sm: "p-3", md: "p-4", lg: "p-5" },
    },
    defaultVariants: { padding: "md" },
  },
);

export type ArkitectCardProps = React.ComponentProps<"div"> &
  VariantProps<typeof arkitectCardVariants>;

export function ArkitectCard({ className, padding, ...props }: ArkitectCardProps) {
  return (
    <div
      data-slot="arkitect-card"
      className={cn(arkitectCardVariants({ padding }), className)}
      {...props}
    />
  );
}

export function ArkitectCardTitle({
  as: Heading = "h3",
  className,
  ...props
}: React.ComponentProps<"h3"> & { as?: "h3" | "h4" }) {
  return (
    <Heading
      data-slot="arkitect-card-title"
      className={cn(
        "text-base font-medium leading-snug tracking-[-0.01em] text-[color:var(--arkitect-text)]",
        className,
      )}
      {...props}
    />
  );
}

export function ArkitectCardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="arkitect-card-description"
      className={cn("text-sm leading-6 text-[color:var(--arkitect-text-muted)]", className)}
      {...props}
    />
  );
}
