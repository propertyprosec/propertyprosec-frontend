"use client";

import posthog from "posthog-js";

// Next.js 15.2 predates instrumentation-client.ts (15.3+), so PostHog is
// initialized once here, when this client module first loads in the browser.
// Elsewhere, `import posthog from "posthog-js"` reaches this same instance.
if (typeof window !== "undefined") {
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();

  if (token) {
    posthog.init(token, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || undefined,
      defaults: "2026-08-30",
      capture_exceptions: true,
      debug: process.env.NODE_ENV === "development",
    });
  } else if (process.env.NODE_ENV === "development") {
    console.error(
      "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
    );
  }
}

export function PostHogInit() {
  return null;
}
