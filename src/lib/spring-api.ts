import type { ContentItem, DevPulsePreferences } from "./devpulse";

// The only browser configuration is the public Java API origin. No origin means sample mode;
// never put a signing key or provider credential in this browser bundle.
export const apiOrigin =
  (import.meta.env["VITE_API_BASE_URL"] as string | undefined)?.replace(/\/$/, "") ?? "";
// Keep HTTP status with the message so the provider distinguishes an expired session (401) from outages.
export class ApiFailure extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
let csrf: string | undefined;
// Shared transport: obtain CSRF for writes -> send JSON with cookies -> translate errors -> parse optional JSON.
// credentials: include lets the browser send/store the HttpOnly cookie without JavaScript reading it.
export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  if (!apiOrigin) throw new ApiFailure(503, "No API address is configured.");
  // Fetch a fresh token before every mutation, including login/register. Spring validates the echoed header.
  if (method !== "GET") {
    const response = await fetch(`${apiOrigin}/api/v1/auth/csrf`, { credentials: "include" });
    if (!response.ok)
      throw new ApiFailure(response.status, "Unable to establish a secure request.");
    csrf = ((await response.json()) as { token: string }).token;
  }
  let response: Response;
  try {
    response = await fetch(`${apiOrigin}/api/v1${path}`, {
      method,
      credentials: "include",
      headers: { "Content-Type": "application/json", ...(csrf ? { "X-XSRF-TOKEN": csrf } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new ApiFailure(503, "Cannot reach the DevPulse service. Please try again.");
  }
  // Live failures propagate to the UI; they must never trigger sample-content fallback.
  if (!response.ok) {
    const error = (await response
      .json()
      .catch(() => ({ message: "The request could not be completed." }))) as { message?: string };
    if (response.status === 403) csrf = undefined;
    throw new ApiFailure(response.status, error.message ?? "The request could not be completed.");
  }
  // Some controllers return no body; handle both explicit empty responses and an empty text body below.
  if (response.status === 204 || response.headers.get("content-length") === "0")
    return undefined as T;
  const text = await response.text();
  return text ? (JSON.parse(text) as T) : (undefined as T);
}
// Response contracts mirror controller DTOs. Password hashes and JWT values are intentionally absent.
export interface Account {
  id: string;
  email: string;
  roles: string[];
}
export interface FeedPage {
  items: ContentItem[];
  page: number;
  size: number;
  total: number;
}
export interface WeeklyDigest {
  id: string;
  isRead: boolean;
  weekStart: string;
  items: ContentItem[];
}
// Feature-level helpers keep endpoint paths and save-vs-unsave HTTP methods out of UI components.
export const springApi = {
  me: () => api<Account>("/users/me"),
  preferences: () => api<DevPulsePreferences>("/preferences"),
  putPreferences: (value: DevPulsePreferences) =>
    api<DevPulsePreferences>("/preferences", "PUT", value),
  login: (email: string, password: string) =>
    api<Account>("/auth/login", "POST", { email, password }),
  register: (email: string, password: string) =>
    api<Account>("/auth/register", "POST", { email, password }),
  logout: () => api<void>("/auth/logout", "POST"),
  detail: (id: string) => api<ContentItem>(`/content/${id}`),
  save: (id: string, saved: boolean) => api<void>(`/content/${id}/save`, saved ? "DELETE" : "POST"),
  viewed: (id: string) => api<void>(`/content/${id}/view`, "POST"),
};
