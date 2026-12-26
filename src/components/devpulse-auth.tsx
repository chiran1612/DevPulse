// Import the helpers from react.
import { useState } from "react";
// Import the helpers from @tanstack/react-router.
import { Link } from "@tanstack/react-router";
// Import the helpers from lucide-react.
import { Activity, ArrowRight } from "lucide-react";
// Import the helpers from @/components/ui/button.
import { Button } from "@/components/ui/button";
// Import the helpers from ./devpulse-context.
import { useDevPulse } from "./devpulse-context";
// Import the helpers from @/lib/spring-api.
import { api } from "@/lib/spring-api";
// Null when PostHog is unconfigured, so captures below are safe no-ops.
import { usePostHogSafe } from "@/lib/posthog";

// One form covers login, registration, reset-link requests, and resetting with a URL token.
// Auth mutations go through the shared CSRF/cookie client; passwords remain only in form state.
// Define AccountForm and the inputs used by this part of the application.
export function AccountForm({ reset = false }: { reset?: boolean }) {
  // Access the shared account, preferences, bookmarks, and workspace actions.
  const state = useDevPulse();
  const posthog = usePostHogSafe();
  // reset is route-controlled; mode switches the normal account form without leaving the page.
  // Create mode state and its setMode updater; the argument is the initial value.
  const [mode, setMode] = useState<"login" | "register" | "forgot">(reset ? "forgot" : "login");
  // The local backend seeds this account only with the local Spring profile.
  // import.meta.env.DEV is replaced at build time, so production has no demo credentials.
  // Create email state and its setEmail updater; the argument is the initial value.
  const [email, setEmail] = useState(import.meta.env.DEV && !reset ? "demo@devpulse.local" : "");
  // Create password state and its setPassword updater; the argument is the initial value.
  const [password, setPassword] = useState(import.meta.env.DEV && !reset ? "DevPulseDemo123!" : "");
  // busy prevents repeat submissions; message displays either a service response or a caught error.
  // Create message state and its setMessage updater; the argument is the initial value.
  const [message, setMessage] = useState("");
  // Create busy state and its setBusy updater; the argument is the initial value.
  const [busy, setBusy] = useState(false);
  // Submit flow: prevent navigation -> disable submission -> select reset/forgot/auth request -> show result.
  // Read window.location only during submit (a browser event), never during server rendering.
  // No configured API exposes only a return-to-preview action, not simulated registration.
  // Begin the value returned by this function.
  return (
    // Render main for this part of the workspace.
    <main className="min-h-screen flex items-center justify-center px-5">
      {/* Render section for this part of the workspace. */}
      <section className="w-full max-w-md">
        {/* Render Link for this part of the workspace. */}
        <Link to="/" className="brand mb-10 px-0">
          {/* Render Activity for this part of the workspace. */}
          <Activity className="brand-mark" />
          {/* Display this label or explanatory text in the current view. */}
          DevPulse<span className="text-primary">.</span>
          {/* Close the Link element. */}
        </Link>
        {/* Render div for this part of the workspace. */}
        <div className="eyebrow">Your personal intelligence hub</div>
        {/* Render h1 for this part of the workspace. */}
        <h1 className="page-title">
          {/* Insert the value or conditional result of reset into this view. */}
          {reset
            ? // Use this value when the preceding condition is true.
              "Choose a new password"
            : // Use this value when the preceding condition is false.
              mode === "register"
              ? // Use this value when the preceding condition is true.
                "Create your account"
              : // Use this value when the preceding condition is false.
                mode === "forgot"
                ? // Use this value when the preceding condition is true.
                  "Reset your password"
                : // Use this value when the preceding condition is false.
                  "Welcome back"}
          {/* Close the h1 element. */}
        </h1>
        {/* Render p for this part of the workspace. */}
        <p className="page-subtitle mb-7">Less noise. More signal. A workspace for your stack.</p>
        {/* Insert the value or conditional result of !state.live ? ( into this view. */}
        {!state.live ? (
          // Render or close the displayed element in this part of the page.
          <>
            {/* Render p for this part of the workspace. */}
            <p className="page-subtitle">
              {/* Display this label or explanatory text in the current view. */}
              The Java service has not been connected to this preview.
              {/* Close the p element. */}
            </p>
            {/* Render Button for this part of the workspace. */}
            <Button variant="outline" asChild className="mt-5">
              {/* Render Link for this part of the workspace. */}
              <Link to="/">
                {/* Display this label or explanatory text in the current view. */}
                Return to preview
                {/* Render ArrowRight for this part of the workspace. */}
                <ArrowRight />
                {/* Close the Link element. */}
              </Link>
              {/* Close the Button element. */}
            </Button>
            {/* Render or close the displayed element in this part of the page. */}
          </>
        ) : (
          // Continue the surrounding expression with `) : (`.
          // Render form for this part of the workspace.
          <form
            // Handle submission through the secure API rather than navigating.
            onSubmit={async (event) => {
              // Keep form submission on this page rather than triggering a full-page navigation.
              event.preventDefault();
              // Update busy so React refreshes the affected view.
              setBusy(true);
              // Update the visible status or failure message with this result.
              setMessage("");
              // Start work whose failures are handled by the following catch block.
              try {
                // Check the following condition before continuing.
                if (reset) {
                  // Calculate or store token for the following steps.
                  const token = new URLSearchParams(window.location.search).get("token");
                  // Check the following condition before continuing.
                  if (!token) throw new Error("This reset link is invalid.");
                  // Wait for this asynchronous result before using it in the next step.
                  await api("/auth/reset-password", "POST", { token, password });
                  // No email/token properties: the event marks completion only.
                  posthog?.capture("password_reset_completed");
                  // Update the visible status or failure message with this result.
                  setMessage("Password updated. You can sign in now.");
                  // Use this alternative when the previous condition does not hold.
                } else if (mode === "forgot") {
                  // Calculate or store result for the following steps.
                  const result = await api<{ message: string }>("/auth/forgot-password", "POST", {
                    // Pass email to the surrounding call or object.
                    email,
                    // Close the preceding block or object.
                  });
                  // No email property: never send PII in capture properties.
                  posthog?.capture("password_reset_requested");
                  // Update the visible status or failure message with this result.
                  setMessage(result.message);
                  // Use this alternative when the previous condition does not hold.
                } else await state.authenticate(email, password, mode === "register");
                // Handle a failure from the preceding operation without pretending it succeeded.
              } catch (e) {
                // Update the visible status or failure message with this result.
                setMessage(e instanceof Error ? e.message : "Unable to complete this request.");
                // Run cleanup whether the preceding operation succeeds or fails.
              } finally {
                // Update busy so React refreshes the affected view.
                setBusy(false);
                // Close the preceding block or object.
              }
              // Close the preceding block or object.
            }}
            // Close the preceding argument list.
          >
            {/* Vite removes this dev-only hint and the prefilled credentials from production. */}
            {import.meta.env.DEV && !reset && mode === "login" && (
              // Render p for this part of the workspace.
              <p className="text-[10px] text-muted-foreground mb-5">
                {/* Display this label or explanatory text in the current view. */}
                Local demo: demo@devpulse.local
                {/* Close the p element. */}
              </p>
            )}
            {/* Require this condition as well as the preceding condition. */}
            {!reset && (
              // Render label for this part of the workspace.
              <label className="text-xs block mb-5">
                {/* Display this label or explanatory text in the current view. */}
                Email
                {/* Render input for this part of the workspace. */}
                <input
                  // Apply the shared visual styles without changing the data.
                  className="field"
                  // Set the browser input or button behavior.
                  type="email"
                  // Tell the browser which kind of saved form value to offer.
                  autoComplete="email"
                  // Pass required to the surrounding call or object.
                  required
                  // Display the current state value in this control.
                  value={email}
                  // Update email so React refreshes the affected view.
                  onChange={(event) => setEmail(event.target.value)}
                  // Render input for this part of the workspace.
                />
                {/* Close the label element. */}
              </label>
              // Close the preceding block or object.
            )}
            {/* Require this condition as well as the preceding condition. */}
            {(reset || mode !== "forgot") && (
              // Render label for this part of the workspace.
              <label className="text-xs block mb-5">
                {/* Display this label or explanatory text in the current view. */}
                Password
                {/* Render input for this part of the workspace. */}
                <input
                  // Apply the shared visual styles without changing the data.
                  className="field"
                  // Set the browser input or button behavior.
                  type="password"
                  // Require at least 12 characters, matching the API password rule.
                  minLength={12}
                  // Limit the password to 72 characters, matching the API validation.
                  maxLength={72}
                  // Tell the browser which kind of saved form value to offer.
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  // Pass required to the surrounding call or object.
                  required
                  // Display the current state value in this control.
                  value={password}
                  // Update password so React refreshes the affected view.
                  onChange={(event) => setPassword(event.target.value)}
                  // Render input for this part of the workspace.
                />
                {/* Render span for this part of the workspace. */}
                <span className="text-[10px] text-muted-foreground block mt-2">
                  {/* Display this label or explanatory text in the current view. */}
                  At least 12 characters
                  {/* Close the span element. */}
                </span>
                {/* Close the label element. */}
              </label>
              // Close the preceding block or object.
            )}
            {/* Require this condition as well as the preceding condition. */}
            {message && (
              // Render p for this part of the workspace.
              <p role="status" className="text-sm text-security mb-5">
                {/* Insert the value or conditional result of message into this view. */}
                {message}
                {/* Close the p element. */}
              </p>
              // Close the preceding block or object.
            )}
            {/* Render Button for this part of the workspace. */}
            <Button type="submit" className="w-full" disabled={busy}>
              {/* Insert the value or conditional result of busy into this view. */}
              {busy
                ? // Use this value when the preceding condition is true.
                  "Please wait…"
                : // Use this value when the preceding condition is false.
                  reset
                  ? // Use this value when the preceding condition is true.
                    "Update password"
                  : // Use this value when the preceding condition is false.
                    mode === "register"
                    ? // Use this value when the preceding condition is true.
                      "Create account"
                    : // Use this value when the preceding condition is false.
                      mode === "forgot"
                      ? // Use this value when the preceding condition is true.
                        "Send reset link"
                      : // Use this value when the preceding condition is false.
                        "Sign in"}
              {/* Render ArrowRight for this part of the workspace. */}
              <ArrowRight />
              {/* Close the Button element. */}
            </Button>
            {/* Require this condition as well as the preceding condition. */}
            {!reset && (
              // Render div for this part of the workspace.
              <div className="flex justify-between mt-5">
                {/* Render Button for this part of the workspace. */}
                <Button
                  // Select the existing button appearance.
                  variant="link"
                  // Select the existing control or icon size.
                  size="sm"
                  // Connect a click to this workspace action.
                  onClick={() => {
                    // Update mode so React refreshes the affected view.
                    setMode(mode === "register" ? "login" : "register");
                    // Update the visible status or failure message with this result.
                    setMessage("");
                    // Close the preceding block or object.
                  }}
                  // Close the preceding argument list.
                >
                  {/* Insert the value or conditional result of mode === "register" ? "Already have an account?" : "Create an account" into this view. */}
                  {mode === "register" ? "Already have an account?" : "Create an account"}
                  {/* Close the Button element. */}
                </Button>
                {/* Render Button for this part of the workspace. */}
                <Button
                  // Select the existing button appearance.
                  variant="link"
                  // Select the existing control or icon size.
                  size="sm"
                  // Connect a click to this workspace action.
                  onClick={() => {
                    // Update mode so React refreshes the affected view.
                    setMode(mode === "forgot" ? "login" : "forgot");
                    // Update the visible status or failure message with this result.
                    setMessage("");
                    // Close the preceding block or object.
                  }}
                  // Close the preceding argument list.
                >
                  {/* Insert the value or conditional result of mode === "forgot" ? "Back to sign in" : "Forgot password?" into this view. */}
                  {mode === "forgot" ? "Back to sign in" : "Forgot password?"}
                  {/* Close the Button element. */}
                </Button>
                {/* Close the div element. */}
              </div>
              // Close the preceding block or object.
            )}
            {/* Require this condition as well as the preceding condition. */}
            {reset && (
              // Render Button for this part of the workspace.
              <Button asChild variant="link" className="mt-4">
                {/* Render Link for this part of the workspace. */}
                <Link to="/">Back to sign in</Link>
                {/* Close the Button element. */}
              </Button>
              // Close the preceding block or object.
            )}
            {/* Close the form element. */}
          </form>
          // Close the preceding block or object.
        )}
        {/* Close the section element. */}
      </section>
      {/* Close the main element. */}
    </main>
    // Close the preceding argument list.
  );
  // Close the preceding block or object.
}
