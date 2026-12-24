import posthog from "posthog-js";

// Visit tracking. Runs once in the browser before the app hydrates.
// Events go to /ingest on this origin (proxied to PostHog in next.config.mjs),
// so the strict CSP stays at 'self' and no third-party host is contacted.
const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const region = process.env.NEXT_PUBLIC_POSTHOG_REGION === "eu" ? "eu" : "us";

if (key && process.env.NODE_ENV === "production") {
  posthog.init(key, {
    api_host: "/ingest",
    ui_host: `https://${region}.posthog.com`,
    defaults: "2025-05-24",
    // Nothing is stored in the browser, so no consent banner is needed.
    // Requires "Enable cookieless tracking" in the PostHog project settings.
    cookieless_mode: "always",
    person_profiles: "never",
  });
}
