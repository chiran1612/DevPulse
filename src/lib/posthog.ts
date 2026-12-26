import { usePostHog, type PostHog } from "@posthog/react";

// Client PostHog configuration. The project token is a public browser key, but it still
// belongs in environment configuration (.env.local / host env), never hardcoded in source.
// VITE_POSTHOG_KEY / VITE_POSTHOG_HOST are accepted as shorter aliases.
function readEnvValue(name: string): string | undefined {
  const value = (import.meta.env as Record<string, string | undefined>)[name];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

export const posthogProjectToken =
  readEnvValue("VITE_PUBLIC_POSTHOG_PROJECT_TOKEN") ?? readEnvValue("VITE_POSTHOG_KEY");

// Default matches this project's EU PostHog project (see posthog.json); env overrides it.
export const posthogHost =
  readEnvValue("VITE_PUBLIC_POSTHOG_HOST") ??
  readEnvValue("VITE_POSTHOG_HOST") ??
  "https://eu.i.posthog.com";

export const posthogUiHost = posthogHost.includes("eu.")
  ? "https://eu.posthog.com"
  : "https://us.posthog.com";

export const isPostHogConfigured = Boolean(posthogProjectToken);

let hasWarnedMissingToken = false;

// Missing configuration must never break the app, but in development it must not fail
// silently either: log the exact wizard message once, browser-side only.
export function warnMissingPostHogToken() {
  if (
    !posthogProjectToken &&
    import.meta.env.DEV &&
    typeof window !== "undefined" &&
    !hasWarnedMissingToken
  ) {
    hasWarnedMissingToken = true;
    console.error(
      "VITE_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
    );
  }
}

// usePostHog() returns an uninitialized default instance when no provider/token is
// configured, so callers must not capture through it. This wrapper returns null then.
export function usePostHogSafe(): PostHog | null {
  const posthog = usePostHog();
  return isPostHogConfigured ? posthog : null;
}
