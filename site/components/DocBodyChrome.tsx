import { DocsBody } from "fumadocs-ui/page";
import type { ReactNode } from "react";

/** Prose wrapper around server-rendered MDX content. */
export function DocBodyChrome({ children }: { children: ReactNode }) {
  return (
    <DocsBody className="flex-1">
      <div className="mx-auto w-full">{children}</div>
    </DocsBody>
  );
}
