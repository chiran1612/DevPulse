import { PostHog } from "posthog-node";

// Server-side PostHog client (posthog-node). Singleton so one client is reused across
// requests; returns null when unconfigured so missing keys never break a handler.
// flushAt 1 + flushInterval 0 + short timeout: this app runs in short-lived edge
// handlers (Nitro/Cloudflare), so callers await a bounded flush before returning.
let posthogClient: PostHog | null = null;
let hasWarnedMissingToken = false;

function readServerEnv(...names: string[]): string | undefined {
  const processEnv =
    typeof process !== "undefined" ? (process.env as Record<string, string | undefined>) : {};
  const viteEnv = import.meta.env as Record<string, string | undefined>;
  for (const name of names) {
    const value = processEnv[name] ?? viteEnv[name];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}

export function getPostHogClient(): PostHog | null {
  const token = readServerEnv("VITE_PUBLIC_POSTHOG_PROJECT_TOKEN", "VITE_POSTHOG_KEY");

  if (!token) {
    const isProduction =
      import.meta.env.PROD ||
      (typeof process !== "undefined" && process.env["NODE_ENV"] === "production");
    if (!isProduction && !hasWarnedMissingToken) {
      hasWarnedMissingToken = true;
      console.warn(
        "VITE_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
      );
    }
    return null;
  }

  if (!posthogClient) {
    posthogClient = new PostHog(token, {
      host:
        readServerEnv("VITE_PUBLIC_POSTHOG_HOST", "VITE_POSTHOG_HOST") ??
        "https://eu.i.posthog.com",
      flushAt: 1,
      flushInterval: 0,
      requestTimeout: 2000,
      fetchRetryCount: 0,
      enableExceptionAutocapture: true,
    });
  }
  return posthogClient;
}

type ServerEventProperties = Record<string, string | number | boolean | undefined>;

// Capture one server event object-style (posthog-node v6) and await a bounded flush.
// distinctId/sessionId come from the client's tracing headers when present.
// Analytics failures are swallowed: they must never fail the handler's own work.
export async function captureServerEvent(
  event: string,
  properties: ServerEventProperties,
  distinctId?: string | null,
  sessionId?: string | null,
): Promise<void> {
  const posthog = getPostHogClient();
  if (!posthog) return;
  posthog.capture({
    distinctId: distinctId?.trim() || "anonymous",
    event,
    properties: {
      ...properties,
      $session_id: sessionId?.trim() || undefined,
      source: "api",
    },
  });
  await posthog.flush().catch(() => {});
}

// Report an uncaught server error, then flush with the same bounded/no-throw rule.
export async function captureServerException(error: unknown): Promise<void> {
  const posthog = getPostHogClient();
  if (!posthog) return;
  posthog.captureException(error, { properties: { source: "tanstack_start_request" } });
  await posthog.flush().catch(() => {});
}
