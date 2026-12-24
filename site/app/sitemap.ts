import type { MetadataRoute } from "next";
import { source } from "@/lib/source";
import { SITE_URL } from "@/lib/site";

/** The home page plus every indexable guide page. */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = source
    .getPages()
    .filter((page) => !page.data.noindex && !page.data.canonical)
    .map((page) => {
      const stamp = page.data.updated ?? page.data.lastModified;
      const modified = stamp ? new Date(stamp) : undefined;
      return {
        url: `${SITE_URL}${page.url}`,
        ...(modified && !Number.isNaN(modified.getTime())
          ? { lastModified: modified }
          : {}),
      };
    });
  return [{ url: SITE_URL }, ...pages];
}
