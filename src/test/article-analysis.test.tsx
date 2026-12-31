import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ArticleAnalysis } from "@/components/article-analysis";
import { sampleContent } from "@/lib/devpulse";
import { ApiFailure, springApi, type ArticleAnalysisResult } from "@/lib/spring-api";

const state = {
  live: true,
  account: { id: "user-1", email: "dev@example.test", roles: ["USER"] } as {
    id: string;
    email: string;
    roles: string[];
  } | null,
};

const savedResult: ArticleAnalysisResult = {
  summary: "Review the upgrade.",
  keyConcepts: ["Compatibility"],
  whyItMatters: "Your Java dependencies may need updates.",
  whatToLearnNext: "Run the tests before and after upgrading.",
  generatedAt: "2026-12-30T17:00:00Z",
};

vi.mock("@/lib/spring-api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/spring-api")>("@/lib/spring-api");
  return {
    ...actual,
    springApi: {
      ...actual.springApi,
      getArticleAnalysis: vi.fn(),
      analyseArticle: vi.fn(),
    },
  };
});
vi.mock("@/components/devpulse-context", () => ({
  useDevPulse: () => state,
}));

beforeEach(() => {
  state.live = true;
  state.account = { id: "user-1", email: "dev@example.test", roles: ["USER"] };
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

function renderAnalysis() {
  const article = sampleContent[0]!;
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ArticleAnalysis article={article} />
    </QueryClientProvider>,
  );
  return article;
}

it("shows a saved analysis by default without calling Ollama", async () => {
  vi.mocked(springApi.getArticleAnalysis).mockResolvedValue(savedResult);
  const article = renderAnalysis();
  expect(await screen.findByText("Review the upgrade.")).toBeVisible();
  expect(screen.getByText("Compatibility")).toBeVisible();
  expect(screen.getByText("Your Java dependencies may need updates.")).toBeVisible();
  expect(screen.getByText("Run the tests before and after upgrading.")).toBeVisible();
  expect(screen.getByRole("button", { name: "Regenerate" })).toBeVisible();
  expect(vi.mocked(springApi.getArticleAnalysis)).toHaveBeenCalledTimes(1);
  expect(vi.mocked(springApi.getArticleAnalysis).mock.calls[0]?.[0]).toBe(article.id);
  expect(vi.mocked(springApi.getArticleAnalysis).mock.calls[0]?.[1]).toBeInstanceOf(AbortSignal);
  expect(springApi.analyseArticle).not.toHaveBeenCalled();
});

it("regenerates a fresh analysis and replaces the displayed result", async () => {
  const freshResult: ArticleAnalysisResult = {
    summary: "Updated migration summary.",
    keyConcepts: ["Spring Boot 4"],
    whyItMatters: "Helps prioritize breaking changes.",
    whatToLearnNext: "Review the changelog entries for your starters.",
    generatedAt: "2026-12-30T17:15:00Z",
  };
  vi.mocked(springApi.getArticleAnalysis).mockResolvedValue(savedResult);
  vi.mocked(springApi.analyseArticle).mockResolvedValue(freshResult);

  const article = renderAnalysis();
  expect(await screen.findByText("Review the upgrade.")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Regenerate" }));

  expect(await screen.findByText("Updated migration summary.")).toBeVisible();
  expect(screen.getByText("Spring Boot 4")).toBeVisible();
  expect(screen.queryByText("Review the upgrade.")).not.toBeInTheDocument();
  expect(vi.mocked(springApi.analyseArticle)).toHaveBeenCalledTimes(1);
  expect(vi.mocked(springApi.analyseArticle).mock.calls[0]?.[0]).toBe(article.id);
  expect(vi.mocked(springApi.analyseArticle).mock.calls[0]?.[1]).toBeInstanceOf(AbortSignal);
  expect(vi.mocked(springApi.analyseArticle).mock.calls[0]?.[2]).toBe(true);
});

it("keeps the saved analysis visible when regeneration fails", async () => {
  vi.mocked(springApi.getArticleAnalysis).mockResolvedValue(savedResult);
  vi.mocked(springApi.analyseArticle).mockRejectedValueOnce(new Error("Ollama down"));

  renderAnalysis();
  expect(await screen.findByText("Review the upgrade.")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Regenerate" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Could not regenerate this analysis. Please try again.",
  );
  expect(screen.getByText("Review the upgrade.")).toBeVisible();
  expect(screen.getByRole("button", { name: "Regenerate" })).toBeEnabled();
});

it("generates on click when no saved analysis exists yet", async () => {
  vi.mocked(springApi.getArticleAnalysis).mockResolvedValue(null);
  vi.mocked(springApi.analyseArticle).mockResolvedValue(savedResult);

  const article = renderAnalysis();
  const analyseButton = await screen.findByRole("button", { name: "Analyse with AI" });
  expect(springApi.analyseArticle).not.toHaveBeenCalled();

  fireEvent.click(analyseButton);
  expect(await screen.findByText("Review the upgrade.")).toBeVisible();
  expect(screen.getByRole("button", { name: "Regenerate" })).toBeVisible();
  expect(vi.mocked(springApi.analyseArticle)).toHaveBeenCalledTimes(1);
  expect(vi.mocked(springApi.analyseArticle).mock.calls[0]?.[0]).toBe(article.id);
  expect(vi.mocked(springApi.analyseArticle).mock.calls[0]?.[1]).toBeInstanceOf(AbortSignal);
  expect(vi.mocked(springApi.analyseArticle).mock.calls[0]?.[2]).toBe(false);
});

it("allows a manual retry and displays ApiFailure messages", async () => {
  vi.mocked(springApi.getArticleAnalysis).mockResolvedValue(null);
  vi.mocked(springApi.analyseArticle)
    .mockRejectedValueOnce(new ApiFailure(429, "Too many requests. Wait a moment and try again."))
    .mockRejectedValueOnce(new Error("Unexpected network failure"));

  renderAnalysis();
  fireEvent.click(await screen.findByRole("button", { name: "Analyse with AI" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Too many requests. Wait a moment and try again.",
  );
  expect(springApi.analyseArticle).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Could not analyse this article. Please try again.",
  );
});

it("retries loading saved analysis when the initial GET fails", async () => {
  vi.mocked(springApi.getArticleAnalysis)
    .mockRejectedValueOnce(new ApiFailure(503, "Backend unavailable."))
    .mockResolvedValueOnce(savedResult);

  renderAnalysis();
  expect(await screen.findByRole("alert")).toHaveTextContent("Backend unavailable.");
  expect(springApi.analyseArticle).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  await waitFor(() => expect(screen.getByText("Review the upgrade.")).toBeVisible());
  expect(springApi.getArticleAnalysis).toHaveBeenCalledTimes(2);
  expect(springApi.analyseArticle).not.toHaveBeenCalled();
});

it("requires a live backend when not in live mode", () => {
  state.live = false;
  state.account = null;
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ArticleAnalysis article={sampleContent[0]!} />
    </QueryClientProvider>,
  );
  expect(screen.getByText("AI analysis requires a live backend.")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Analyse with AI" })).not.toBeInTheDocument();
  expect(springApi.getArticleAnalysis).not.toHaveBeenCalled();
  expect(springApi.analyseArticle).not.toHaveBeenCalled();
});
