// Import the helpers from @tanstack/react-query.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
// Import { for use in this class.
import {
  // Pass Outlet to the surrounding call or object.
  Outlet,
  // Pass Link to the surrounding call or object.
  Link,
  // Pass createRootRouteWithContext to the surrounding call or object.
  createRootRouteWithContext,
  // Pass useRouter to the surrounding call or object.
  useRouter,
  // Pass HeadContent to the surrounding call or object.
  HeadContent,
  // Pass Scripts to the surrounding call or object.
  Scripts,
  // Continue the surrounding expression with `type ErrorComponentProps,`.
  type ErrorComponentProps,
  // Load the listed exports from @tanstack/react-router.
} from "@tanstack/react-router";
// Import the types and helpers from react.
import { useEffect, type ReactNode } from "react";

// Import the helpers from ../styles.css?url.
import appCss from "../styles.css?url";
// Import the helpers from @/components/devpulse-context.
import { DevPulseProvider } from "@/components/devpulse-context";
// Import the helpers from ../lib/lovable-error-reporting.
import { reportLovableError } from "../lib/lovable-error-reporting";
import { PostHogProvider } from "@posthog/react";
// PostHog stays inert without a configured token; see src/lib/posthog.ts.
import {
  posthogHost,
  posthogProjectToken,
  posthogUiHost,
  usePostHogSafe,
  warnMissingPostHogToken,
} from "../lib/posthog";

// Define NotFoundComponent and the inputs used by this part of the application.
function NotFoundComponent() {
  // Begin the value returned by this function.
  return (
    // Render div for this part of the workspace.
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      {/* Render div for this part of the workspace. */}
      <div className="max-w-md text-center">
        {/* Render h1 for this part of the workspace. */}
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        {/* Render h2 for this part of the workspace. */}
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        {/* Render p for this part of the workspace. */}
        <p className="mt-2 text-sm text-muted-foreground">
          {/* Display this label or explanatory text in the current view. */}
          The page you're looking for doesn't exist or has been moved.
          {/* Close the p element. */}
        </p>
        {/* Render div for this part of the workspace. */}
        <div className="mt-6">
          {/* Render Link for this part of the workspace. */}
          <Link
            // Pass the to option to this element.
            to="/"
            // Apply the shared visual styles without changing the data.
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            // Close the preceding argument list.
          >
            {/* Display this label or explanatory text in the current view. */}
            Go home
            {/* Close the Link element. */}
          </Link>
          {/* Close the div element. */}
        </div>
        {/* Close the div element. */}
      </div>
      {/* Close the div element. */}
    </div>
    // Close the preceding argument list.
  );
  // Close the preceding block or object.
}

// Define ErrorComponent and the inputs used by this part of the application.
function ErrorComponent({ error, reset }: ErrorComponentProps) {
  // Continue the operation on console using the shown method or property.
  console.error(error);
  // Calculate or store router for the following steps.
  const router = useRouter();
  const posthog = usePostHogSafe();
  // Run this side effect after rendering; the dependency list controls when it repeats.
  useEffect(() => {
    // Continue the surrounding expression with `reportLovableError(error, { boundary: "tanstack_root_error_component" });`.
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
    // Mirror the root error to PostHog alongside the existing Lovable reporting.
    posthog?.captureException(error);
    // Continue the surrounding expression with `}, [error]);`.
  }, [error, posthog]);

  // Begin the value returned by this function.
  return (
    // Render div for this part of the workspace.
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      {/* Render div for this part of the workspace. */}
      <div className="max-w-md text-center">
        {/* Render h1 for this part of the workspace. */}
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {/* Display this label or explanatory text in the current view. */}
          This page didn't load
          {/* Close the h1 element. */}
        </h1>
        {/* Render p for this part of the workspace. */}
        <p className="mt-2 text-sm text-muted-foreground">
          {/* Display this label or explanatory text in the current view. */}
          Something went wrong on our end. You can try refreshing or head back home.
          {/* Close the p element. */}
        </p>
        {/* Render div for this part of the workspace. */}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {/* Render button for this part of the workspace. */}
          <button
            // Connect a click to this workspace action.
            onClick={() => {
              // Continue the operation on router using the shown method or property.
              router.invalidate();
              // Continue the surrounding expression with `reset();`.
              reset();
              // Close the preceding block or object.
            }}
            // Apply the shared visual styles without changing the data.
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            // Close the preceding argument list.
          >
            {/* Display this label or explanatory text in the current view. */}
            Try again
            {/* Close the button element. */}
          </button>
          {/* Render a for this part of the workspace. */}
          <a
            // Point to the original source or the requested destination.
            href="/"
            // Apply the shared visual styles without changing the data.
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
            // Close the preceding argument list.
          >
            {/* Display this label or explanatory text in the current view. */}
            Go home
            {/* Close the a element. */}
          </a>
          {/* Close the div element. */}
        </div>
        {/* Close the div element. */}
      </div>
      {/* Close the div element. */}
    </div>
    // Close the preceding argument list.
  );
  // Close the preceding block or object.
}

// Continue the surrounding expression with `export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({`.
export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Define the head field, callback, or option in this contract.
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    // Define the meta field, callback, or option in this contract.
    meta: [
      // Set the meta option in this object.
      { charSet: "utf-8" },
      // Set the meta option in this object.
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      // Set the meta option in this object.
      { title: "DevPulse — Developer Intelligence" },
      // Begin the next record or block.
      {
        // Define the name field, callback, or option in this contract.
        name: "description",
        // Define the content field, callback, or option in this contract.
        content: "Your personal developer intelligence hub. Less noise, more signal.",
        // Close the preceding block or object.
      },
      // Set the meta option in this object.
      { name: "author", content: "DevPulse" },
      // Set the meta option in this object.
      { property: "og:title", content: "DevPulse — Developer Intelligence" },
      // Set the meta option in this object.
      { property: "og:description", content: "Your personal developer intelligence hub." },
      // Set the meta option in this object.
      { property: "og:type", content: "website" },
      // Set the meta option in this object.
      { name: "twitter:card", content: "summary_large_image" },
      // Close the preceding list.
    ],
    // Define the links field, callback, or option in this contract.
    links: [
      {
        rel: "preconnect",
        href: "https://fonts.googleapis.com",
      },
      {
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
        crossOrigin: "anonymous",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Instrument+Sans:ital,wght@0,400..700;1,400..700&family=Literata:ital,opsz,wght@0,7..72,400..700;1,7..72,400..700&family=IBM+Plex+Mono:wght@400;500&display=swap",
      },
      // Begin the next record or block.
      {
        // Define the rel field, callback, or option in this contract.
        rel: "stylesheet",
        // Define the href field, callback, or option in this contract.
        href: appCss,
        // Close the preceding block or object.
      },
      // Set the links option in this object.
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      // Close the preceding list.
    ],
    // Close the preceding block or object.
  }),
  // Define the shell component field, callback, or option in this contract.
  shellComponent: RootShell,
  // Define the component field, callback, or option in this contract.
  component: RootComponent,
  // Define the not found component field, callback, or option in this contract.
  notFoundComponent: NotFoundComponent,
  // Define the error component field, callback, or option in this contract.
  errorComponent: ErrorComponent,
  // Close the preceding block or object.
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="color-scheme" content="light dark" />
        <script
          // Keep inline and synchronous to prevent a flash of the wrong color scheme before CSS paints.
          dangerouslySetInnerHTML={{
            __html:
              'try{var t=localStorage.getItem("color-scheme");if(t==="light"||t==="dark"){document.querySelector(\'meta[name="color-scheme"]\').content=t}}catch(e){}',
          }}
        />
        <HeadContent />
      </head>
      {/* Render body for this part of the workspace. */}
      <body>
        {/* PostHogProvider wraps the whole app (incl. the root error component) only
            when a token is configured; without one the app renders unchanged. */}
        {posthogProjectToken ? (
          <PostHogProvider
            apiKey={posthogProjectToken}
            options={{
              api_host: posthogHost,
              ui_host: posthogUiHost,
              defaults: "2026-08-30",
              capture_exceptions: true,
              // Silent by default: events are viewed in the PostHog dashboard, not the
              // console. Append ?__posthog_debug=true to the URL to re-enable SDK logs.
              debug:
                typeof window !== "undefined" &&
                new URLSearchParams(window.location.search).get("__posthog_debug") === "true",
              tracing_headers: typeof window !== "undefined" ? [window.location.hostname] : [],
            }}
          >
            {children}
          </PostHogProvider>
        ) : (
          children
        )}
        {/* Render Scripts for this part of the workspace. */}
        <Scripts />
        {/* Close the body element. */}
      </body>
      {/* Close the html element. */}
    </html>
    // Close the preceding argument list.
  );
  // Close the preceding block or object.
}

// Shared providers stay outside the leaf page: navigating changes Outlet, not workspace ownership.
// Define RootComponent and the inputs used by this part of the application.
function RootComponent() {
  // Continue the operation on const { queryClient } = Route using the shown method or property.
  const { queryClient } = Route.useRouteContext();
  // Fail loudly in development (only) when PostHog is unconfigured; production no-ops.
  useEffect(() => {
    warnMissingPostHogToken();
  }, []);

  // Begin the value returned by this function.
  return (
    // Render QueryClientProvider for this part of the workspace.
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      {/* Render DevPulseProvider for this part of the workspace. */}
      <DevPulseProvider>
        {/* Render Outlet for this part of the workspace. */}
        <Outlet />
        {/* Close the DevPulseProvider element. */}
      </DevPulseProvider>
      {/* Close the QueryClientProvider element. */}
    </QueryClientProvider>
    // Close the preceding argument list.
  );
  // Close the preceding block or object.
}
