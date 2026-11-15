import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Activity, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDevPulse } from "./devpulse-context";
import { api } from "@/lib/spring-api";

// One form covers login, registration, reset-link requests, and resetting with a URL token.
// Auth mutations go through the shared CSRF/cookie client; passwords remain only in form state.
export function AccountForm({ reset = false }: { reset?: boolean }) {
  const state = useDevPulse();
  // reset is route-controlled; mode switches the normal account form without leaving the page.
  const [mode, setMode] = useState<"login" | "register" | "forgot">(reset ? "forgot" : "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // busy prevents repeat submissions; message displays either a service response or a caught error.
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  // Submit flow: prevent navigation -> disable submission -> select reset/forgot/auth request -> show result.
  // Read window.location only during submit (a browser event), never during server rendering.
  // No configured API exposes only a return-to-preview action, not simulated registration.
  return (
    <main className="min-h-screen flex items-center justify-center px-5">
      <section className="w-full max-w-md">
        <Link to="/" className="brand mb-10 px-0">
          <Activity className="brand-mark" />
          DevPulse<span className="text-primary">.</span>
        </Link>
        <div className="eyebrow">Your personal intelligence hub</div>
        <h1 className="page-title">
          {reset
            ? "Choose a new password"
            : mode === "register"
              ? "Create your account"
              : mode === "forgot"
                ? "Reset your password"
                : "Welcome back"}
        </h1>
        <p className="page-subtitle mb-7">Less noise. More signal. A workspace for your stack.</p>
        {!state.live ? (
          <>
            <p className="page-subtitle">
              The Java service has not been connected to this preview.
            </p>
            <Button variant="outline" asChild className="mt-5">
              <Link to="/">
                Return to preview
                <ArrowRight />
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
                  setMessage("Password updated. You can sign in now.");
                } else if (mode === "forgot") {
                  const result = await api<{ message: string }>("/auth/forgot-password", "POST", {
                    email,
                  });
                  setMessage(result.message);
                } else await state.authenticate(email, password, mode === "register");
              } catch (e) {
                setMessage(e instanceof Error ? e.message : "Unable to complete this request.");
              } finally {
                setBusy(false);
              }
            }}
          >
            {!reset && (
              <label className="text-xs block mb-5">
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
              <label className="text-xs block mb-5">
                Password
                <input
                  className="field"
                  type="password"
                  minLength={12}
                  maxLength={72}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
                <span className="text-[10px] text-muted-foreground block mt-2">
                  At least 12 characters
                </span>
              </label>
            )}
            {message && (
              <p role="status" className="text-sm text-security mb-5">
                {message}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy
                ? "Please wait…"
                : reset
                  ? "Update password"
                  : mode === "register"
                    ? "Create account"
                    : mode === "forgot"
                      ? "Send reset link"
                      : "Sign in"}
              <ArrowRight />
            </Button>
            {!reset && (
              <div className="flex justify-between mt-5">
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => {
                    setMode(mode === "register" ? "login" : "register");
                    setMessage("");
                  }}
                >
                  {mode === "register" ? "Already have an account?" : "Create an account"}
                </Button>
                <Button
                  variant="link"
                  size="sm"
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
              <Button asChild variant="link" className="mt-4">
                <Link to="/">Back to sign in</Link>
              </Button>
            )}
          </form>
        )}
      </section>
    </main>
  );
}
