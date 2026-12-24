import "server-only";
import type { ComponentType } from "react";
import { DocsPage } from "fumadocs-ui/page";
import type { TOCItemType } from "fumadocs-core/toc";

import { DocBodyChrome } from "@/components/DocBodyChrome";
import { DocsBreadcrumb } from "@/components/DocsBreadcrumb";
import { getMDXComponents } from "@/mdx-components";

type LoadedPage = { data: any; url?: string; path?: string };

const getIsoDate = (value: unknown): string | undefined => {
  if (value == null) return undefined;
  const date = new Date(value as string | number | Date);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
};

/**
 * Shared `<DocsPage>` chrome for the guide: resolves the page body (async
 * `data.load()` or sync `data.body`), then renders breadcrumb, TOC and the MDX
 * through `DocBodyChrome`.
 */
export async function DocsChromePage({ page }: { page: LoadedPage }) {
  const data = page.data;
  const loaded =
    typeof data.load === "function"
      ? await data.load()
      : { body: data.body, toc: data.toc ?? [] };

  const toc: TOCItemType[] = loaded.toc ?? [];
  const MDX = loaded.body as ComponentType<{
    components?: Record<string, ComponentType>;
  }>;

  return (
    <DocsPage
      toc={toc}
      lastUpdate={getIsoDate(data.updated ?? data.lastModified)}
      breadcrumb={{ component: <DocsBreadcrumb /> }}
    >
      <DocBodyChrome>
        <header className="not-prose mb-8 flex flex-col gap-3 border-b border-line-structure pb-6">
          {(data.eyebrow || data.readingTime) && (
            <p className="eyebrow font-mono text-xs uppercase tracking-wider text-text-tertiary">
              {[data.eyebrow, data.readingTime && `${data.readingTime} min read`]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
          <h1 className="font-analog text-3xl font-medium tracking-tight text-text-primary">
            {data.title}
          </h1>
          {data.description && (
            <p className="text-lg text-text-secondary">{data.description}</p>
          )}
        </header>
        <MDX components={getMDXComponents()} />
      </DocBodyChrome>
    </DocsPage>
  );
}
