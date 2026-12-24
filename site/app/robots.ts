import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** One wildcard rule: search engines and AI agents may read everything public. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/ingest/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
