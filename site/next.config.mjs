import path from "path";
import { fileURLToPath } from "url";
import { createMDX } from "fumadocs-mdx/next";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const withMDX = createMDX();

const cspHeader =
  process.env.NODE_ENV === "production"
    ? [
        "default-src 'self'",
        "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' https: blob: data:",
        "font-src 'self'",
        "connect-src 'self'",
        "worker-src 'self' blob:",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
        "upgrade-insecure-requests",
      ].join("; ")
    : "";

// First-party proxy for PostHog, so tracking needs no CSP exception.
const posthogRegion = process.env.NEXT_PUBLIC_POSTHOG_REGION === "eu" ? "eu" : "us";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // PostHog API paths end with a slash; without this each event costs a 308.
  skipTrailingSlashRedirect: true,
  rewrites() {
    return [
      {
        source: "/ingest/static/:path*",
        destination: `https://${posthogRegion}-assets.i.posthog.com/static/:path*`,
      },
      {
        source: "/ingest/array/:path*",
        destination: `https://${posthogRegion}-assets.i.posthog.com/array/:path*`,
      },
      {
        source: "/ingest/:path*",
        destination: `https://${posthogRegion}.i.posthog.com/:path*`,
      },
    ];
  },
  allowedDevOrigins: ["127.0.0.1"],
  experimental: {
    scrollRestoration: true,
    optimizePackageImports: ["lucide-react", "fumadocs-ui"],
  },
  productionBrowserSourceMaps: false,
  typescript: {
    // Type errors in the inherited UI components are tracked by
    // `pnpm typecheck`; they should not block a deploy.
    ignoreBuildErrors: true,
  },
  turbopack: {
    // The site lives in a subfolder of the playbook; pin the root here so a
    // lockfile higher up the tree is never picked instead.
    root: __dirname,
  },
  headers() {
    const headers = [
      {
        source: "/:path*",
        headers: [
          { key: "x-frame-options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
    if (cspHeader) {
      headers.push({
        source: "/:path((?!api).*)*",
        headers: [{ key: "Content-Security-Policy", value: cspHeader }],
      });
    }
    return headers;
  },
  redirects() {
    // One canonical host: www serves nothing itself.
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.hermesoptimizer.com" }],
        destination: "https://hermesoptimizer.com/:path*",
        permanent: true,
      },
    ];
  },
};

export default withMDX(nextConfig);
