// Import the types and helpers from ./devpulse.
import type { ContentItem, DevPulsePreferences } from "./devpulse";

// The only browser configuration is the public Java API origin. No origin means sample mode;
// never put a signing key or provider credential in this browser bundle.
// Continue the surrounding expression with `export const apiOrigin =`.
export const apiOrigin =
  // Continue the operation on (import using the shown method or property.
  (import.meta.env["VITE_API_BASE_URL"] as string | undefined)?.replace(/\/$/, "") ?? "";
// Keep HTTP status with the message so the provider distinguishes an expired session (401) from outages.
// Define ApiFailure and its dependencies and operations.
export class ApiFailure extends Error {
  // Continue the surrounding expression with `constructor(`.
  constructor(
    // Define the status field, callback, or option in this contract.
    public status: number,
    // Define the message field, callback, or option in this contract.
    message: string,
    // Continue the surrounding expression with `) {`.
  ) {
    // Continue the surrounding expression with `super(message);`.
    super(message);
    // Close the preceding block or object.
  }
  // Close the preceding block or object.
}
// Calculate or store csrf for the following steps.
let csrf: string | undefined;
// Shared transport: obtain CSRF for writes -> send JSON with cookies -> translate errors -> parse optional JSON.
// credentials: include lets the browser send/store the HttpOnly cookie without JavaScript reading it.
// A caller can cancel either step of the request by passing the same signal to both fetch calls.
export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  // Check the following condition before continuing.
  if (!apiOrigin) throw new ApiFailure(503, "No API address is configured.");
  // Fetch a fresh token before every mutation, including login/register. Spring validates the echoed header.
  // Check the following condition before continuing.
  if (method !== "GET") {
    let csrfResponse: Response;
    try {
      // Send and accept the HttpOnly session cookies without reading them in JavaScript.
      csrfResponse = await fetch(`${apiOrigin}/api/v1/auth/csrf`, {
        credentials: "include",
        ...(signal ? { signal } : {}),
      });
    } catch (e) {
      if (signal?.aborted || (e instanceof Error && e.name === "AbortError")) throw e;
      throw new ApiFailure(503, "Cannot reach the DevPulse service. Please try again.");
    }
    // Check the following condition before continuing.
    if (!csrfResponse.ok)
      // Stop this operation with the specified validation or service error.
      throw new ApiFailure(csrfResponse.status, "Unable to establish a secure request.");
    // Assign the computed value to csrf for use in the following steps.
    csrf = ((await csrfResponse.json()) as { token: string }).token;
    // Close the preceding block or object.
  }
  // Calculate or store response for the following steps.
  let response: Response;
  // Start work whose failures are handled by the following catch block.
  try {
    // Send the HTTP request to the separately hosted Spring Boot API.
    response = await fetch(`${apiOrigin}/api/v1${path}`, {
      // Pass method to the surrounding call or object.
      method,
      // Send and accept the HttpOnly session cookies without reading them in JavaScript.
      credentials: "include",
      // Define the headers field, callback, or option in this contract.
      headers: { "Content-Type": "application/json", ...(csrf ? { "X-XSRF-TOKEN": csrf } : {}) },
      ...(signal ? { signal } : {}),
      // Continue the operation on  using the shown method or property.
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      // Close the preceding block or object.
    });
    // Continue the surrounding expression with `} catch (e) {`.
  } catch (e) {
    // Preserve cancellation so closing an article doesn't look like a backend outage.
    if (signal?.aborted || (e instanceof Error && e.name === "AbortError")) throw e;
    // Stop this operation with the specified validation or service error.
    throw new ApiFailure(503, "Cannot reach the DevPulse service. Please try again.");
    // Close the preceding block or object.
  }
  // Live failures propagate to the UI; they must never trigger sample-content fallback.
  // Check the following condition before continuing.
  if (!response.ok) {
    // User-visible failure message; live failures never become sample data.
    const error = (await response
      // Continue the operation on  using the shown method or property.
      .json()
      // Handle a failure from the preceding operation without pretending it succeeded.
      .catch(() => ({ message: "The request could not be completed." }))) as { message?: string };
    // Check the following condition before continuing.
    if (response.status === 403) csrf = undefined;
    // Stop this operation with the specified validation or service error.
    throw new ApiFailure(response.status, error.message ?? "The request could not be completed.");
    // Close the preceding block or object.
  }
  // Some controllers return no body; handle both explicit empty responses and an empty text body below.
  // Check the following condition before continuing.
  if (response.status === 204 || response.headers.get("content-length") === "0")
    // Return the computed result to the caller.
    return undefined as T;
  // Calculate or store text for the following steps.
  const text = await response.text();
  // Return the computed result to the caller.
  return text ? (JSON.parse(text) as T) : (undefined as T);
  // Close the preceding block or object.
}
// Response contracts mirror controller DTOs. Password hashes and JWT values are intentionally absent.
// Define the Account contract without adding runtime behavior.
export interface Account {
  // Unique identifier used to address this record.
  id: string;
  // Define the email field, callback, or option in this contract.
  email: string;
  // Account permissions returned without password or token data.
  roles: string[];
  // Close the preceding block or object.
}
// Define the FeedPage contract without adding runtime behavior.
export interface FeedPage {
  // Define the items field, callback, or option in this contract.
  items: ContentItem[];
  // Zero-based page number sent to the API.
  page: number;
  // Maximum number of rows requested on a page.
  size: number;
  // Number of matching rows in the service candidate window.
  total: number;
  // Close the preceding block or object.
}
// Define the WeeklyDigest contract without adding runtime behavior.
export interface WeeklyDigest {
  // Unique identifier used to address this record.
  id: string;
  // Whether the digest owner has marked this list read.
  isRead: boolean;
  // UTC Monday identifying the persisted weekly digest.
  weekStart: string;
  // Define the items field, callback, or option in this contract.
  items: ContentItem[];
  // Close the preceding block or object.
}
// Match the JSON fields Spring serializes from ArticleAnalysis.Saved.
export interface ArticleAnalysisResult {
  summary: string;
  keyConcepts: string[];
  whyItMatters: string;
  whatToLearnNext: string;
  generatedAt: string;
}
// Feature-level helpers keep endpoint paths and save-vs-unsave HTTP methods out of UI components.
// Continue the surrounding expression with `export const springApi = {`.
export const springApi = {
  // Define the me field, callback, or option in this contract.
  me: () => api<Account>("/users/me"),
  // Define the preferences field, callback, or option in this contract.
  preferences: () => api<DevPulsePreferences>("/preferences"),
  // Define the put preferences field, callback, or option in this contract.
  putPreferences: (value: DevPulsePreferences) =>
    // Set the put preferences option in this object.
    api<DevPulsePreferences>("/preferences", "PUT", value),
  // Define the login field, callback, or option in this contract.
  login: (email: string, password: string) =>
    // Set the login option in this object.
    api<Account>("/auth/login", "POST", { email, password }),
  // Define the register field, callback, or option in this contract.
  register: (email: string, password: string) =>
    // Set the register option in this object.
    api<Account>("/auth/register", "POST", { email, password }),
  // Define the logout field, callback, or option in this contract.
  logout: () => api<void>("/auth/logout", "POST"),
  // Define the detail field, callback, or option in this contract.
  detail: (id: string) => api<ContentItem>(`/content/${id}`),
  // GET /api/v1/content/{id}/analysis returns 204 when no saved analysis exists yet.
  // api() returns undefined for 204. Convert it to null so React Query treats the lookup as successful.
  getArticleAnalysis: async (id: string, signal?: AbortSignal) =>
    (await api<ArticleAnalysisResult | undefined>(
      `/content/${id}/analysis`,
      "GET",
      undefined,
      signal,
    )) ?? null,
  // POST /api/v1/content/{id}/analysis has no body. regenerate=true forces a fresh Ollama run.
  analyseArticle: (id: string, signal?: AbortSignal, regenerate = false) =>
    api<ArticleAnalysisResult>(
      `/content/${id}/analysis${regenerate ? "?regenerate=true" : ""}`,
      "POST",
      undefined,
      signal,
    ),
  // Define the save field, callback, or option in this contract.
  save: (id: string, saved: boolean) => api<void>(`/content/${id}/save`, saved ? "DELETE" : "POST"),
  // Define the viewed field, callback, or option in this contract.
  viewed: (id: string) => api<void>(`/content/${id}/view`, "POST"),
  // Close the preceding block or object.
};
