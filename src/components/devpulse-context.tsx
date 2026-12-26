// Import the types and helpers from react.
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
// Import the types and helpers from @/lib/devpulse.
import { toggleSaved, type DevPulsePreferences } from "@/lib/devpulse";
// Import the types and helpers from @/lib/spring-api.
import { api, apiOrigin, ApiFailure, springApi, type Account } from "@/lib/spring-api";
// Null when PostHog is unconfigured, so every capture below is a safe no-op.
import { usePostHogSafe } from "@/lib/posthog";

// Shared workspace contract used by every page. Modal/filter state stays local to Dashboard,
// but account, preferences, saved IDs, history IDs, and search survive leaf navigation.
// Define the PreviewState contract without adding runtime behavior.
interface PreviewState {
  // Define the topics field, callback, or option in this contract.
  topics: string[];
  // Define the set topics field, callback, or option in this contract.
  setTopics: (topics: string[]) => void;
  // IDs of bookmarked items, shared across pages.
  saved: string[];
  // Define the save field, callback, or option in this contract.
  save: (id: string) => void;
  // IDs of viewed articles in the shared workspace.
  history: string[];
  // Define the viewed field, callback, or option in this contract.
  viewed: (id: string) => void;
  // Current search phrase shared by the dashboard pages.
  search: string;
  // Define the set search field, callback, or option in this contract.
  setSearch: (value: string) => void;
  // Define the strict field, callback, or option in this contract.
  strict: boolean;
  // Define the set strict field, callback, or option in this contract.
  setStrict: (value: boolean) => void;
  // Whether requests use the configured Spring Boot service.
  live: boolean;
  // Safe signed-in account details, or null when signed out.
  account: Account | null;
  // Tracks restoration of the signed-in workspace.
  loading: boolean;
  // User-visible failure message; live failures never become sample data.
  error: string;
  // Change counter used to trigger fresh list reads.
  revision: number;
  // Define the authenticate field, callback, or option in this contract.
  authenticate: (email: string, password: string, register: boolean) => Promise<void>;
  // Define the logout field, callback, or option in this contract.
  logout: () => Promise<void>;
  // Define the reload field, callback, or option in this contract.
  reload: () => Promise<void>;
  // Define the preferences field, callback, or option in this contract.
  preferences: DevPulsePreferences;
  // Define the update preferences field, callback, or option in this contract.
  updatePreferences: (value: DevPulsePreferences) => void;
  // Close the preceding block or object.
}
// Calculate or store preview context for the following steps.
const PreviewContext = createContext<PreviewState | null>(null);
// Preview-only starter topics. Configured live mode clears these before loading real user preferences.
// Calculate or store initial for the following steps.
const initial: DevPulsePreferences = {
  // Followed technology names that drive feed eligibility.
  technologies: ["Java", "Spring Boot", "PostgreSQL", "Docker", "Generative AI"],
  // Selected technologies that receive additional ranking weight.
  priorityTechnologies: [],
  // Selected experience level stored with the account preferences.
  experience: "Intermediate",
  // Controls strict, related, or exploratory topic matching.
  discovery: "strict",
  // Custom terms used to match relevant content.
  keywords: [],
  // Close the preceding block or object.
};
// Root-mounted owner of the workspace state. See docs/CODE_FLOW.md for the complete request sequence.
// Define DevPulseProvider and the inputs used by this part of the application.
export function DevPulseProvider({ children }: { children: ReactNode }) {
  // Create live state and its setLive updater; the argument is the initial value.
  const [live, setLive] = useState(false);
  // Create preferences state and its setPreferences updater; the argument is the initial value.
  const [preferences, setPreferences] = useState<DevPulsePreferences>(initial);
  // A ref lets event callbacks merge the latest preferences rather than an older render snapshot.
  // Keep a stable mutable reference between renders without triggering another render.
  const current = useRef(preferences);
  // Continue the operation on current using the shown method or property.
  current.current = preferences;
  // Serialize preference writes so rapid checkbox changes reach the service in the same order.
  // Keep a stable mutable reference between renders without triggering another render.
  const queue = useRef(Promise.resolve());
  // Create saved state and its setSaved updater; the argument is the initial value.
  const [saved, setSaved] = useState<string[]>([]);
  // Create history state and its setHistory updater; the argument is the initial value.
  const [history, setHistory] = useState<string[]>([]);
  // Create search state and its setSearch updater; the argument is the initial value.
  const [search, setSearch] = useState("");
  // Create account state and its setAccount updater; the argument is the initial value.
  const [account, setAccount] = useState<Account | null>(null);
  // Create loading state and its setLoading updater; the argument is the initial value.
  const [loading, setLoading] = useState(true);
  // Create error state and its setError updater; the argument is the initial value.
  const [error, setError] = useState("");
  // Create revision state and its setRevision updater; the argument is the initial value.
  const [revision, setRevision] = useState(0);
  const posthog = usePostHogSafe();
  // Restore session first; then read preferences/bookmarks/history in parallel. Only a 401 means signed out.
  // Other failures stay visible, and revision tells the dashboard to refresh after a successful read.
  // Calculate or store reload for the following steps.
  const reload = async () => {
    // Check whether this is sample mode.
    if (!live) return;
    // Update loading so React refreshes the affected view.
    setLoading(true);
    // Start work whose failures are handled by the following catch block.
    try {
      // Calculate or store user for the following steps.
      const user = await springApi.me();
      // Update account so React refreshes the affected view.
      setAccount(user);
      // Identify on every restored session (page refresh and right after login/register
      // via reload). Email is a person property only, never an event property.
      posthog?.identify(user.id, { email: user.email });
      // Start independent preference, bookmark, and history reads together.
      const [p, s, h] = await Promise.all([
        // Continue the operation on springApi using the shown method or property.
        springApi.preferences(),
        // Continue the surrounding expression with `api<string[]>("/saved/ids"),`.
        api<string[]>("/saved/ids"),
        // Continue the surrounding expression with `api<string[]>("/history/ids"),`.
        api<string[]>("/history/ids"),
        // Close the preceding list.
      ]);
      // Update preferences so React refreshes the affected view.
      setPreferences(p);
      // Update saved so React refreshes the affected view.
      setSaved(s);
      // Update history so React refreshes the affected view.
      setHistory(h);
      // Update the visible status or failure message with this result.
      setError("");
      // Update revision so React refreshes the affected view.
      setRevision((value) => value + 1);
      // Handle a failure from the preceding operation without pretending it succeeded.
    } catch (e) {
      // Check whether the session is missing or expired.
      if (e instanceof ApiFailure && e.status === 401) {
        // Update account so React refreshes the affected view.
        setAccount(null);
        // Update saved so React refreshes the affected view.
        setSaved([]);
        // Update history so React refreshes the affected view.
        setHistory([]);
        // Use this alternative when the previous condition does not hold.
      } else setError(e instanceof Error ? e.message : "Unable to load your workspace.");
      // Run cleanup whether the preceding operation succeeds or fails.
    } finally {
      // Update loading so React refreshes the affected view.
      setLoading(false);
      // Close the preceding block or object.
    }
    // Close the preceding block or object.
  };
  // Choose live/sample mode after hydration so server and browser initial renders agree.
  // Run this side effect after rendering; the dependency list controls when it repeats.
  useEffect(() => {
    // Check the following condition before continuing.
    if (apiOrigin) {
      // Update live so React refreshes the affected view.
      setLive(true);
      // Update preferences so React refreshes the affected view.
      setPreferences({ ...initial, technologies: [] });
      // Use this alternative when the previous condition does not hold.
    } else setLoading(false);
    // Continue the surrounding expression with `}, []);`.
  }, []);
  // Run this side effect after rendering; the dependency list controls when it repeats.
  useEffect(() => {
    // Check the following condition before continuing.
    if (live) void reload();
    // Continue the surrounding expression with `}, [live]);`.
  }, [live]);
  // Preview changes are memory-only. Live changes are optimistic, queued, and reloaded on rejection.
  // Calculate or store update preferences for the following steps.
  const updatePreferences = (value: DevPulsePreferences) => {
    // Check whether this is sample mode.
    if (!live) {
      // Update preferences so React refreshes the affected view.
      setPreferences(value);
      // Continue the surrounding expression with `return;`.
      return;
      // Close the preceding block or object.
    }
    // Check whether a signed-in account is available.
    if (!account) return;
    // Update preferences so React refreshes the affected view.
    setPreferences(value);
    // Define the callback used by the surrounding render or operation.
    queue.current = queue.current.then(async () => {
      // Start work whose failures are handled by the following catch block.
      try {
        // Wait for this asynchronous result before using it in the next step.
        await springApi.putPreferences(value);
        // Update the visible status or failure message with this result.
        setError("");
        // Update revision so React refreshes the affected view.
        setRevision((n) => n + 1);
        // Handle a failure from the preceding operation without pretending it succeeded.
      } catch (e) {
        // Update the visible status or failure message with this result.
        setError(e instanceof Error ? e.message : "Unable to save preferences.");
        // Wait for this asynchronous result before using it in the next step.
        await reload();
        // Close the preceding block or object.
      }
      // Close the preceding block or object.
    });
    // Close the preceding block or object.
  };
  // Do not assume a live write succeeded: read saved IDs back from the service, then refresh the list.
  // Calculate or store save for the following steps.
  const save = (id: string) => {
    // Check whether this is sample mode.
    if (!live) {
      // Update saved so React refreshes the affected view.
      setSaved((values) => toggleSaved(values, id));
      // Continue the surrounding expression with `return;`.
      return;
      // Close the preceding block or object.
    }
    // Start the asynchronous operation; the attached handlers process its result and errors.
    void springApi
      // Continue the operation on  using the shown method or property.
      .save(id, saved.includes(id))
      // Apply then to the preceding result to build the next value.
      .then(async () => {
        // Capture only after the service confirms the toggle; saved was read pre-call.
        posthog?.capture(saved.includes(id) ? "article_unsaved" : "article_saved", {
          article_id: id,
        });
        // Update saved so React refreshes the affected view.
        setSaved(await api<string[]>("/saved/ids"));
        // Update revision so React refreshes the affected view.
        setRevision((value) => value + 1);
        // Close the preceding block or object.
      })
      // Handle a failure from the preceding operation without pretending it succeeded.
      .catch((e) => setError(e instanceof Error ? e.message : "Unable to save item."));
    // Close the preceding block or object.
  };
  // Preview history de-duplicates IDs; live history is persisted per user and read back from the service.
  // Calculate or store viewed for the following steps.
  const viewed = (id: string) => {
    // Check whether this is sample mode.
    if (!live) {
      // Update history so React refreshes the affected view.
      setHistory((values) => [id, ...values.filter((value) => value !== id)]);
      // Continue the surrounding expression with `return;`.
      return;
      // Close the preceding block or object.
    }
    // Start the asynchronous operation; the attached handlers process its result and errors.
    void springApi
      // Continue the operation on  using the shown method or property.
      .viewed(id)
      // Update history so React refreshes the affected view.
      .then(async () => setHistory(await api<string[]>("/history/ids")))
      // Handle a failure from the preceding operation without pretending it succeeded.
      .catch((e) => setError(e instanceof Error ? e.message : "Unable to update history."));
    // Close the preceding block or object.
  };
  // The auth request sets an HttpOnly cookie; reload reads the account and workspace using that cookie.
  // Calculate or store authenticate for the following steps.
  const authenticate = async (email: string, password: string, register: boolean) => {
    // Wait for this asynchronous result before using it in the next step.
    await (register ? springApi.register : springApi.login)(email, password);
    // Wait for this asynchronous result before using it in the next step.
    await reload();
    // identify() already ran inside reload(); capture the auth outcome in the handler.
    posthog?.capture(register ? "user_signed_up" : "user_logged_in", { auth_method: "email" });
    // Close the preceding block or object.
  };
  // Revoke on the service first, then clear account-specific state so the next user does not see it.
  // Calculate or store logout for the following steps.
  const logout = async () => {
    // Wait for this asynchronous result before using it in the next step.
    await springApi.logout();
    // Capture while still identified, then reset so the next person on this browser
    // does not inherit this account's PostHog identity.
    posthog?.capture("user_logged_out");
    posthog?.reset();
    // Update account so React refreshes the affected view.
    setAccount(null);
    // Update saved so React refreshes the affected view.
    setSaved([]);
    // Update history so React refreshes the affected view.
    setHistory([]);
    // Update preferences so React refreshes the affected view.
    setPreferences({ ...initial, technologies: [] });
    // Update search so React refreshes the affected view.
    setSearch("");
    // Update revision so React refreshes the affected view.
    setRevision((value) => value + 1);
    // Close the preceding block or object.
  };
  // Removing a followed technology also removes its priority flag. strict is a convenience view of discovery.
  // Begin the value returned by this function.
  return (
    // Render PreviewContext.Provider for this part of the workspace.
    <PreviewContext.Provider
      // Display the current state value in this control.
      value={{
        // Define the topics field, callback, or option in this contract.
        topics: preferences.technologies,
        // Define the set topics field, callback, or option in this contract.
        setTopics: (technologies) =>
          // Set the set topics option in this object.
          updatePreferences({
            // Set the set topics option in this object.
            ...current.current,
            // Set the set topics option in this object.
            technologies,
            // Selected technologies that receive additional ranking weight.
            priorityTechnologies: current.current.priorityTechnologies.filter(
              (tag) =>
                // Selected technologies that receive additional ranking weight.
                technologies.includes(tag),
              // Close the preceding argument list.
            ),
            // Close the preceding block or object.
          }),
        // Pass saved to the surrounding call or object.
        saved,
        // Pass save to the surrounding call or object.
        save,
        // Pass history to the surrounding call or object.
        history,
        // Pass viewed to the surrounding call or object.
        viewed,
        // Pass search to the surrounding call or object.
        search,
        // Pass setSearch to the surrounding call or object.
        setSearch,
        // Define the strict field, callback, or option in this contract.
        strict: preferences.discovery === "strict",
        // Define the set strict field, callback, or option in this contract.
        setStrict: (value) =>
          // Set the set strict option in this object.
          updatePreferences({ ...current.current, discovery: value ? "strict" : "explore" }),
        // Pass live to the surrounding call or object.
        live,
        // Pass account to the surrounding call or object.
        account,
        // Pass loading to the surrounding call or object.
        loading,
        // Pass error to the surrounding call or object.
        error,
        // Pass revision to the surrounding call or object.
        revision,
        // Pass authenticate to the surrounding call or object.
        authenticate,
        // Pass logout to the surrounding call or object.
        logout,
        // Pass reload to the surrounding call or object.
        reload,
        // Pass preferences to the surrounding call or object.
        preferences,
        // Pass updatePreferences to the surrounding call or object.
        updatePreferences,
        // Close the preceding block or object.
      }}
      // Close the preceding argument list.
    >
      {/* Insert the value or conditional result of children into this view. */}
      {children}
      {/* Close the PreviewContext.Provider element. */}
    </PreviewContext.Provider>
    // Close the preceding argument list.
  );
  // Close the preceding block or object.
}
// Fail clearly if a feature is accidentally rendered outside the root workspace provider.
// Define useDevPulse and the inputs used by this part of the application.
export function useDevPulse() {
  // Read the shared workspace provided by the root page layout.
  const state = useContext(PreviewContext);
  // Check the following condition before continuing.
  if (!state) throw new Error("DevPulse context is missing");
  // Return the shared workspace state to the caller.
  return state;
  // Close the preceding block or object.
}
