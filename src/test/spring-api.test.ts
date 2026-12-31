import { afterEach, describe, expect, it, vi } from "vitest";
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});
describe("Spring API integration", () => {
  it("gets fresh CSRF tokens for every mutation and includes cookies", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "https://api.example.test");
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ token: "first" })))
      .mockResolvedValueOnce(new Response("", { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ token: "second" })))
      .mockResolvedValueOnce(new Response("", { status: 200 }));
    vi.stubGlobal("fetch", fetcher);
    const { api } = await import("@/lib/spring-api");
    await api("/content/123/save", "POST");
    await api("/content/123/save", "DELETE");
    expect(fetcher.mock.calls[0]?.[0]).toBe("https://api.example.test/api/v1/auth/csrf");
    expect(fetcher.mock.calls[1]?.[1]).toMatchObject({
      credentials: "include",
      headers: { "X-XSRF-TOKEN": "first" },
    });
    expect(fetcher.mock.calls[3]?.[1]).toMatchObject({
      credentials: "include",
      headers: { "X-XSRF-TOKEN": "second" },
    });
  });
  it("reports an API failure instead of returning sample news", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "https://api.example.test");
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ message: "Service unavailable" }), { status: 503 }),
        ),
    );
    const { api } = await import("@/lib/spring-api");
    await expect(api("/feed")).rejects.toThrow("Service unavailable");
  });
  it("does not attempt a connection when the origin is absent", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "");
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    const { api } = await import("@/lib/spring-api");
    await expect(api("/feed")).rejects.toThrow("No API address is configured.");
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("forwards AbortSignal to CSRF and mutation requests and preserves abort errors", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "https://api.example.test");
    const controller = new AbortController();
    const abortError = new DOMException("Aborted", "AbortError");
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ token: "tok" })))
      .mockImplementationOnce(() => {
        controller.abort();
        return Promise.reject(abortError);
      });
    vi.stubGlobal("fetch", fetcher);
    const { springApi } = await import("@/lib/spring-api");
    await expect(springApi.analyseArticle("abc-123", controller.signal)).rejects.toBe(abortError);
    expect(fetcher.mock.calls[0]?.[1]).toMatchObject({ signal: controller.signal });
    expect(fetcher.mock.calls[1]?.[0]).toBe(
      "https://api.example.test/api/v1/content/abc-123/analysis",
    );
    expect(fetcher.mock.calls[1]?.[1]).toMatchObject({
      method: "POST",
      credentials: "include",
      signal: controller.signal,
      headers: { "X-XSRF-TOKEN": "tok" },
    });
  });
  it("loads saved analysis as null on 204 and appends regenerate=true when requested", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "https://api.example.test");
    const controller = new AbortController();
    const saved = {
      summary: "Fresh summary.",
      keyConcepts: ["Java"],
      whyItMatters: "Matters.",
      whatToLearnNext: "Try it.",
      generatedAt: "2026-12-30T17:00:00Z",
    };
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ token: "regen-tok" })))
      .mockResolvedValueOnce(new Response(JSON.stringify(saved), { status: 200 }));
    vi.stubGlobal("fetch", fetcher);
    const { springApi } = await import("@/lib/spring-api");
    await expect(springApi.getArticleAnalysis("abc-123", controller.signal)).resolves.toBeNull();
    expect(fetcher.mock.calls[0]?.[0]).toBe(
      "https://api.example.test/api/v1/content/abc-123/analysis",
    );
    expect(fetcher.mock.calls[0]?.[1]).toMatchObject({
      method: "GET",
      credentials: "include",
      signal: controller.signal,
    });
    await expect(springApi.analyseArticle("abc-123", controller.signal, true)).resolves.toEqual(
      saved,
    );
    expect(fetcher.mock.calls[2]?.[0]).toBe(
      "https://api.example.test/api/v1/content/abc-123/analysis?regenerate=true",
    );
    expect(fetcher.mock.calls[2]?.[1]).toMatchObject({
      method: "POST",
      credentials: "include",
      signal: controller.signal,
      headers: { "X-XSRF-TOKEN": "regen-tok" },
    });
  });
});
