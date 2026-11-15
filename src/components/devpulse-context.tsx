import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { toggleSaved, type DevPulsePreferences } from "@/lib/devpulse";
import { api, apiOrigin, ApiFailure, springApi, type Account } from "@/lib/spring-api";

// Shared workspace contract used by every page. Modal/filter state stays local to Dashboard,
// but account, preferences, saved IDs, history IDs, and search survive leaf navigation.
interface PreviewState {
  topics: string[];
  setTopics: (topics: string[]) => void;
  saved: string[];
  save: (id: string) => void;
  history: string[];
  viewed: (id: string) => void;
  search: string;
  setSearch: (value: string) => void;
  strict: boolean;
  setStrict: (value: boolean) => void;
  live: boolean;
  account: Account | null;
  loading: boolean;
  error: string;
  revision: number;
  authenticate: (email: string, password: string, register: boolean) => Promise<void>;
  logout: () => Promise<void>;
  reload: () => Promise<void>;
  preferences: DevPulsePreferences;
  updatePreferences: (value: DevPulsePreferences) => void;
}
const PreviewContext = createContext<PreviewState | null>(null);
// Preview-only starter topics. Configured live mode clears these before loading real user preferences.
const initial: DevPulsePreferences = {
  technologies: ["Java", "Spring Boot", "PostgreSQL", "Docker", "Generative AI"],
  priorityTechnologies: [],
  experience: "Intermediate",
  discovery: "strict",
  keywords: [],
};
// Root-mounted owner of the workspace state. See docs/CODE_FLOW.md for the complete request sequence.
export function DevPulseProvider({ children }: { children: ReactNode }) {
  const [live, setLive] = useState(false);
  const [preferences, setPreferences] = useState<DevPulsePreferences>(initial);
  // A ref lets event callbacks merge the latest preferences rather than an older render snapshot.
  const current = useRef(preferences);
  current.current = preferences;
  // Serialize preference writes so rapid checkbox changes reach the service in the same order.
  const queue = useRef(Promise.resolve());
  const [saved, setSaved] = useState<string[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  // Restore session first; then read preferences/bookmarks/history in parallel. Only a 401 means signed out.
  // Other failures stay visible, and revision tells the dashboard to refresh after a successful read.
  const reload = async () => {
    if (!live) return;
    setLoading(true);
    try {
      const user = await springApi.me();
      setAccount(user);
      const [p, s, h] = await Promise.all([
        springApi.preferences(),
        api<string[]>("/saved/ids"),
        api<string[]>("/history/ids"),
      ]);
      setPreferences(p);
      setSaved(s);
      setHistory(h);
      setError("");
      setRevision((value) => value + 1);
    } catch (e) {
      if (e instanceof ApiFailure && e.status === 401) {
        setAccount(null);
        setSaved([]);
        setHistory([]);
      } else setError(e instanceof Error ? e.message : "Unable to load your workspace.");
    } finally {
      setLoading(false);
    }
  };
  // Choose live/sample mode after hydration so server and browser initial renders agree.
  useEffect(() => {
    if (apiOrigin) {
      setLive(true);
      setPreferences({ ...initial, technologies: [] });
    } else setLoading(false);
  }, []);
  useEffect(() => {
    if (live) void reload();
  }, [live]);
  // Preview changes are memory-only. Live changes are optimistic, queued, and reloaded on rejection.
  const updatePreferences = (value: DevPulsePreferences) => {
    if (!live) {
      setPreferences(value);
      return;
    }
    if (!account) return;
    setPreferences(value);
    queue.current = queue.current.then(async () => {
      try {
        await springApi.putPreferences(value);
        setError("");
        setRevision((n) => n + 1);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Unable to save preferences.");
        await reload();
      }
    });
  };
  // Do not assume a live write succeeded: read saved IDs back from the service, then refresh the list.
  const save = (id: string) => {
    if (!live) {
      setSaved((values) => toggleSaved(values, id));
      return;
    }
    void springApi
      .save(id, saved.includes(id))
      .then(async () => {
        setSaved(await api<string[]>("/saved/ids"));
        setRevision((value) => value + 1);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Unable to save item."));
  };
  // Preview history de-duplicates IDs; live history is persisted per user and read back from the service.
  const viewed = (id: string) => {
    if (!live) {
      setHistory((values) => [id, ...values.filter((value) => value !== id)]);
      return;
    }
    void springApi
      .viewed(id)
      .then(async () => setHistory(await api<string[]>("/history/ids")))
      .catch((e) => setError(e instanceof Error ? e.message : "Unable to update history."));
  };
  // The auth request sets an HttpOnly cookie; reload reads the account and workspace using that cookie.
  const authenticate = async (email: string, password: string, register: boolean) => {
    await (register ? springApi.register : springApi.login)(email, password);
    await reload();
  };
  // Revoke on the service first, then clear account-specific state so the next user does not see it.
  const logout = async () => {
    await springApi.logout();
    setAccount(null);
    setSaved([]);
    setHistory([]);
    setPreferences({ ...initial, technologies: [] });
    setSearch("");
    setRevision((value) => value + 1);
  };
  // Removing a followed technology also removes its priority flag. strict is a convenience view of discovery.
  return (
    <PreviewContext.Provider
      value={{
        topics: preferences.technologies,
        setTopics: (technologies) =>
          updatePreferences({
            ...current.current,
            technologies,
            priorityTechnologies: current.current.priorityTechnologies.filter((tag) =>
              technologies.includes(tag),
            ),
          }),
        saved,
        save,
        history,
        viewed,
        search,
        setSearch,
        strict: preferences.discovery === "strict",
        setStrict: (value) =>
          updatePreferences({ ...current.current, discovery: value ? "strict" : "explore" }),
        live,
        account,
        loading,
        error,
        revision,
        authenticate,
        logout,
        reload,
        preferences,
        updatePreferences,
      }}
    >
      {children}
    </PreviewContext.Provider>
  );
}
// Fail clearly if a feature is accidentally rendered outside the root workspace provider.
export function useDevPulse() {
  const state = useContext(PreviewContext);
  if (!state) throw new Error("DevPulse context is missing");
  return state;
}
