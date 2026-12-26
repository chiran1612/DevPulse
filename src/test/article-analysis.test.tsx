import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ArticleAnalysis } from "@/components/article-analysis";
import { sampleContent } from "@/lib/devpulse";
import { ApiFailure, springApi } from "@/lib/spring-api";

const state = {
  live: true,
  account: { id: "user-1", email: "dev@example.test", roles: ["USER"] } as {
    id: string;
    email: string;
    roles: string[];
  } | null,
};

vi.mock("@/lib/spring-api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/spring-api")>("@/lib/spring-api");
  return {
    ...actual,
    springApi: {
      ...actual.springApi,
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

function openArticle() {
  const article = sampleContent[0]!;
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ArticleAnalysis article={article} />
    </QueryClientProvider>,
  );
  expect(springApi.analyseArticle).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Analyse with AI" }));
  return article;
}

it("sends only the article ID and renders all four sections", async () => {
  vi.mocked(springApi.analyseArticle).mockResolvedValue({
    summary: "Review the upgrade.",
    keyConcepts: ["Compatibility"],
    whyItMatters: "Your Java dependencies may need updates.",
    whatToLearnNext: "Run the tests before and after upgrading.",
  });
  const article = openArticle();
  expect(await screen.findByText("Review the upgrade.")).toBeVisible();
  expect(screen.getByText("Compatibility")).toBeVisible();
  expect(screen.getByText("Your Java dependencies may need updates.")).toBeVisible();
  expect(screen.getByText("Run the tests before and after upgrading.")).toBeVisible();
  expect(vi.mocked(springApi.analyseArticle)).toHaveBeenCalledTimes(1);
  expect(vi.mocked(springApi.analyseArticle).mock.calls[0]?.[0]).toBe(article.id);
  expect(vi.mocked(springApi.analyseArticle).mock.calls[0]?.[1]).toBeInstanceOf(AbortSignal);
});

it("allows a manual retry and displays ApiFailure messages", async () => {
  vi.mocked(springApi.analyseArticle)
    .mockRejectedValueOnce(new ApiFailure(429, "Too many requests. Wait a moment and try again."))
    .mockRejectedValueOnce(new Error("Unexpected network failure"));
  openArticle();
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Too many requests. Wait a moment and try again.",
  );
  expect(springApi.analyseArticle).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Could not analyse this article. Please try again.",
  );
});

it("explains that AI analysis requires a live backend in sample mode", () => {
  state.live = false;
  state.account = null;
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ArticleAnalysis article={sampleContent[0]!} />
    </QueryClientProvider>,
  );
  expect(screen.getByText("AI analysis requires a live backend.")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Analyse with AI" })).not.toBeInTheDocument();
  expect(springApi.analyseArticle).not.toHaveBeenCalled();
});
