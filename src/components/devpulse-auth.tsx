import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Activity, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDevPulse } from "./devpulse-context";
import { api } from "@/lib/spring-api";
import { usePostHogSafe } from "@/lib/posthog";

export function AccountForm({ reset = false }: { reset?: boolean }) {
  const state = useDevPulse();
  const posthog = usePostHogSafe();
  const [mode, setMode] = useState<"login" | "register" | "forgot">(reset ? "forgot" : "login");
  const [email, setEmail] = useState(import.meta.env.DEV && !reset ? "demo@devpulse.local" : "");
  const [password, setPassword] = useState(import.meta.env.DEV && !reset ? "DevPulseDemo123!" : "");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <div className="auth-shell">
      <aside className="auth-aside" aria-hidden="true">
        <div className="inline-flex items-center gap-2.5 text-anchor-foreground">
          <span className="inline-flex size-9 items-center justify-center rounded-lg border border-anchor-accent/35 text-anchor-accent">
            <Activity className="size-4" />
          </span>
          <span className="font-serif text-2xl font-bold tracking-tight">DevPulse</span>
        </div>

        <div className="max-w-md space-y-4">
          <p className="font-serif text-3xl font-semibold leading-tight text-anchor-foreground">
            Less noise, more signal for the stack you actually ship.
          </p>
          <p className="text-sm leading-relaxed text-anchor-muted">
            Releases, security advisories, repositories, and engineering guides ranked into one calm
            reading list.
          </p>
        </div>

        <p className="text-xs text-anchor-muted">Personal developer intelligence workspace</p>
      </aside>

      <main className="auth-main">
        <section className="w-full max-w-md">
          <Link to="/" className="brand mb-8 px-0 lg:hidden">
            <span className="brand-mark-box" aria-hidden="true">
              <Activity className="brand-mark" />
            </span>
            <span>DevPulse</span>
          </Link>

          <h1 className="page-title">
            {reset
              ? "Choose a new password"
              : mode === "register"
                ? "Create your account"
                : mode === "forgot"
                  ? "Reset your password"
                  : "Welcome back"}
          </h1>
          <p className="page-subtitle mb-7">
            Sign in to sync your technologies, saved reading list, and weekly digest.
          </p>

          {!state.live ? (
            <>
              <p className="page-subtitle">
                The Java service has not been connected to this preview.
              </p>
              <Button variant="outline" asChild className="mt-5">
                <Link to="/">
                  <span>Return to preview</span>
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </>
          ) : (
            <form
              onSubmit={async (event) => {
                event.preventDefault();
                setBusy(true);
                setMessage("");
                try {
                  if (reset) {
                    const token = new URLSearchParams(window.location.search).get("token");
                    if (!token) throw new Error("This reset link is invalid.");
                    await api("/auth/reset-password", "POST", { token, password });
                    posthog?.capture("password_reset_completed");
                    setMessage("Password updated. You can sign in now.");
                  } else if (mode === "forgot") {
                    const result = await api<{ message: string }>("/auth/forgot-password", "POST", {
                      email,
                    });
                    posthog?.capture("password_reset_requested");
                    setMessage(result.message);
                  } else {
                    await state.authenticate(email, password, mode === "register");
                  }
                } catch (e) {
                  setMessage(e instanceof Error ? e.message : "Unable to complete this request.");
                } finally {
                  setBusy(false);
                }
              }}
            >
              {import.meta.env.DEV && !reset && mode === "login" && (
                <p className="text-xs text-muted-foreground mb-5">
                  Local demo: demo@devpulse.local
                </p>
              )}

              {!reset && (
                <label className="text-sm font-medium text-foreground block mb-5">
                  Email
                  <input
                    className="field"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </label>
              )}

              {(reset || mode !== "forgot") && (
                <label className="text-sm font-medium text-foreground block mb-5">
                  Password
                  <span
                    id="password-hint"
                    className="text-xs font-normal text-muted-foreground block mt-1"
                  >
                    At least 12 characters
                  </span>
                  <input
                    className="field"
                    type="password"
                    minLength={12}
                    maxLength={72}
                    aria-describedby="password-hint"
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                </label>
              )}

              {message && (
                <p role="status" className="error-banner">
                  {message}
                </p>
              )}

              <Button type="submit" className="w-full min-h-10" disabled={busy}>
                <span>
                  {busy
                    ? "Please wait…"
                    : reset
                      ? "Update password"
                      : mode === "register"
                        ? "Create account"
                        : mode === "forgot"
                          ? "Send reset link"
                          : "Sign in"}
                </span>
                <ArrowRight aria-hidden="true" />
              </Button>

              {!reset && (
                <div className="flex flex-wrap justify-between gap-2 mt-5">
                  <Button
                    type="button"
                    variant="link"
                    size="sm"
                    className="px-0"
                    onClick={() => {
                      setMode(mode === "register" ? "login" : "register");
                      setMessage("");
                    }}
                  >
                    {mode === "register" ? "Already have an account?" : "Create an account"}
                  </Button>
                  <Button
                    type="button"
                    variant="link"
                    size="sm"
                    className="px-0"
                    onClick={() => {
                      setMode(mode === "forgot" ? "login" : "forgot");
                      setMessage("");
                    }}
                  >
                    {mode === "forgot" ? "Back to sign in" : "Forgot password?"}
                  </Button>
                </div>
              )}

              {reset && (
                <Button asChild variant="link" className="mt-4 px-0">
                  <Link to="/">Back to sign in</Link>
                </Button>
              )}
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
