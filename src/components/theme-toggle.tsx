import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

const STORAGE_KEY = "color-scheme";

function getMetaTag(): HTMLMetaElement | null {
  if (typeof document === "undefined") return null;
  return document.querySelector('meta[name="color-scheme"]');
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function readStoredPreference(): ThemePreference {
  if (typeof window === "undefined") return "system";
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

function applyMetaContent(preference: ThemePreference) {
  const meta = getMetaTag();
  if (!meta) return;
  const root = document.documentElement;
  root.classList.add("theme-switching");
  meta.content = preference === "system" ? "light dark" : preference;
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      root.classList.remove("theme-switching");
    });
  });
}

function writeStoredPreference(preference: ThemePreference) {
  try {
    if (preference === "system") {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, preference);
    }
  } catch {
    // Ignore storage errors (e.g. blocked site data); the meta tag still updates in-memory.
  }
  applyMetaContent(preference);
  window.dispatchEvent(new CustomEvent("devpulse:theme-change", { detail: preference }));
}

function useThemePreference() {
  const [preference, setPreferenceState] = useState<ThemePreference>("system");
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>("light");

  useEffect(() => {
    const initialPref = readStoredPreference();
    setPreferenceState(initialPref);
    setSystemTheme(getSystemTheme());
    applyMetaContent(initialPref);

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleMediaChange = (event: MediaQueryListEvent) => {
      // Never clear a stored override when the OS switches to match it.
      setSystemTheme(event.matches ? "dark" : "light");
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      const next = readStoredPreference();
      setPreferenceState(next);
      applyMetaContent(next);
    };
    const handleLocalSync = (event: Event) => {
      const next = (event as CustomEvent<ThemePreference>).detail;
      setPreferenceState(next);
    };

    mediaQuery.addEventListener("change", handleMediaChange);
    window.addEventListener("storage", handleStorage);
    window.addEventListener("devpulse:theme-change", handleLocalSync);

    return () => {
      mediaQuery.removeEventListener("change", handleMediaChange);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("devpulse:theme-change", handleLocalSync);
    };
  }, []);

  const resolvedTheme: ResolvedTheme = preference === "system" ? systemTheme : preference;

  const setPreference = (next: ThemePreference) => {
    setPreferenceState(next);
    if (typeof window !== "undefined") {
      writeStoredPreference(next);
    }
  };

  // Two-state toggle per guidance: flip the currently rendered scheme; if that matches
  // the current OS preference, clear storage so the site reverts to following the system.
  const toggleTheme = () => {
    const currentSystem = getSystemTheme();
    const target: ResolvedTheme = resolvedTheme === "dark" ? "light" : "dark";
    const next: ThemePreference = target === currentSystem ? "system" : target;
    setPreference(next);
  };

  return { preference, resolvedTheme, systemTheme, setPreference, toggleTheme };
}

export function ThemeToggle() {
  const { resolvedTheme, toggleTheme } = useThemePreference();
  const label = resolvedTheme === "dark" ? "Switch to light mode" : "Switch to dark mode";

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="theme-toggle text-muted-foreground hover:text-foreground"
      aria-label={label}
      title={label}
      onClick={toggleTheme}
    >
      <span className="icon-sun" aria-hidden="true">
        <Sun className="size-4" />
      </span>
      <span className="icon-moon" aria-hidden="true">
        <Moon className="size-4" />
      </span>
    </Button>
  );
}

export function AppearanceControl() {
  const { preference, systemTheme, setPreference } = useThemePreference();
  const options: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
    { value: "system", label: `System (currently ${systemTheme})`, icon: Monitor },
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
  ];

  return (
    <div className="appearance-group" role="group" aria-label="Color theme">
      {options.map(({ value, label, icon: Icon }) => (
        <button
          type="button"
          key={value}
          aria-pressed={preference === value}
          className="appearance-option"
          onClick={() => setPreference(value)}
        >
          <Icon className="size-4" aria-hidden="true" />
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}
