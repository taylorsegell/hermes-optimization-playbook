// Source: arkitect-ui/components/arkitect-ui/primitives/accordion.tsx (over components/ui/accordion.tsx)
"use client";

import * as React from "react";
import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "./accordion.module.css";
import { arkitectCardVariants } from "./card";

export function ArkitectAccordion({
  className,
  ...props
}: React.ComponentProps<typeof AccordionPrimitive.Root>) {
  return (
    <AccordionPrimitive.Root
      data-slot="accordion"
      className={cn(
        arkitectCardVariants({ padding: "none" }),
        "arkitect-accordion divide-y divide-[color:var(--arkitect-border-muted)]",
        className,
      )}
      {...props}
    />
  );
}

export function ArkitectAccordionItem({
  className,
  ...props
}: React.ComponentProps<typeof AccordionPrimitive.Item>) {
  return (
    <AccordionPrimitive.Item
      data-slot="accordion-item"
      className={cn("px-4", className)}
      {...props}
    />
  );
}

export function ArkitectAccordionTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof AccordionPrimitive.Trigger>) {
  return (
    <AccordionPrimitive.Header className="flex">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          "flex flex-1 items-start justify-between gap-4 py-4 text-left text-sm font-medium tracking-[-0.01em] text-[color:var(--arkitect-text)] transition-colors duration-200 motion-reduce:transition-none [&>svg]:text-[color:var(--arkitect-text-soft)] [&[data-state=open]>svg]:rotate-180",
          className,
        )}
        {...props}
      >
        {children}
        <ChevronDown
          aria-hidden
          className="size-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none"
        />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

export function ArkitectAccordionContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof AccordionPrimitive.Content>) {
  return (
    <AccordionPrimitive.Content
      data-slot="accordion-content"
      className={styles.content}
      {...props}
    >
      <div
        className={cn(
          "pb-5 text-sm leading-6 text-[color:var(--arkitect-text-muted)]",
          className,
        )}
      >
        {children}
      </div>
    </AccordionPrimitive.Content>
  );
}
